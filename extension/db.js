export const defaults = { mode: 'sequential', appearance: 'day', fit: 'cover', slideshow: false, minDelay: 30, maxDelay: 90, effect: 'crossfade', duration: 2, hdr: true };
let connection;
export function openDB() {
  if (connection) return connection;
  connection = new Promise((resolve, reject) => {
    const request = indexedDB.open('still-wallpaper-vault', 1);
    request.onupgradeneeded = () => {
      for (const name of ['images', 'assets', 'meta']) request.result.createObjectStore(name, { keyPath: 'id' });
    };
    request.onerror = () => { connection = null; reject(request.error); };
    request.onblocked = () => { connection = null; reject(new Error('Another tab is blocking the image vault. Close older Still tabs and reload.')); };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); connection = null; };
      db.onclose = () => { connection = null; };
      resolve(db);
    };
  });
  return connection;
}
const result = request => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
export async function transact(names, mode, callback) {
  const db = await openDB();
  const tx = db.transaction(names, mode, mode === 'readwrite' ? { durability: 'strict' } : undefined);
  const done = new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onabort = () => reject(tx.error || new Error('Storage transaction was interrupted.')); tx.onerror = () => {}; });
  const stores = Object.fromEntries(names.map(name => [name, tx.objectStore(name)]));
  try { const value = await callback(stores); await done; return value; }
  catch (error) { try { tx.abort(); } catch {} await done.catch(() => {}); throw error; }
}
export const listImages = () => transact(['images'], 'readonly', async s => (await result(s.images.getAll())).sort((a,b) => a.order - b.order || a.id.localeCompare(b.id)));
export const getAsset = id => transact(['assets'], 'readonly', async s => (await result(s.assets.get(id)))?.blob);
export const getSettings = () => transact(['meta'], 'readonly', async s => ({ ...defaults, ...(await result(s.meta.get('settings')))?.value }));
export function saveSettings(value) { return transact(['meta'], 'readwrite', s => result(s.meta.put({id:'settings', value}))); }
export function addImages(records) {
  return transact(['images', 'assets'], 'readwrite', async s => {
    const existing = await result(s.images.getAll());
    let order = Math.max(-1, ...existing.map(i => i.order)) + 1;
    let added = 0;
    for (const record of records) {
      if (existing.some(i => i.id === record.id)) continue;
      const {blob, ...metadata} = record;
      s.images.put({...metadata, order:order++}); s.assets.put({id:record.id, blob}); added++;
      existing.push(metadata);
    }
    return added;
  });
}
export const removeImage = id => transact(['images','assets'], 'readwrite', s => { s.images.delete(id); s.assets.delete(id); });
export function setImageNight(id, night) {
  return transact(['images'], 'readwrite', async s => {
    const image = await result(s.images.get(id));
    if (image) s.images.put({...image, night: Boolean(night)});
  });
}
export function moveImage(id, direction) {
  return transact(['images'], 'readwrite', async s => {
    const images = (await result(s.images.getAll())).sort((a,b) => a.order-b.order || a.id.localeCompare(b.id));
    const from = images.findIndex(i=>i.id===id), to=from+direction;
    if (from<0 || to<0 || to>=images.length) return;
    [images[from], images[to]] = [images[to], images[from]];
    images.forEach((image,order)=>s.images.put({...image,order}));
  });
}
export function randomIndex(length) {
  if (length <= 1) return 0;
  const values = new Uint32Array(1), limit = Math.floor(4294967296 / length) * length;
  do { crypto.getRandomValues(values); } while (values[0] >= limit);
  return values[0] % length;
}
// The cursor read and write share a transaction, so simultaneous new tabs cannot race.
export function chooseOpeningImage(nightOnly = false) {
  return transact(['images','meta'], 'readwrite', async s => {
    const [images, config, cursor] = await Promise.all([result(s.images.getAll()),result(s.meta.get('settings')),result(s.meta.get('cursor'))]);
    images.sort((a,b)=>a.order-b.order || a.id.localeCompare(b.id));
    if (nightOnly) images.splice(0, images.length, ...images.filter(i=>i.night === true));
    if (!images.length) return null;
    const settings = {...defaults,...config?.value};
    const previous = images.findIndex(i=>i.id === cursor?.value);
    let index;
    if (settings.mode === 'random') {
      const candidates = images.filter(i=>images.length===1 || i.id!==cursor?.value);
      index = images.indexOf(candidates[randomIndex(candidates.length)]);
    } else index = (previous + 1) % images.length;
    s.meta.put({id:'cursor',value:images[index].id});
    return images[index];
  });
}
export const setCursor = id => transact(['meta'], 'readwrite', s=>result(s.meta.put({id:'cursor',value:id})));
export async function snapshot() {
  return transact(['images','assets','meta'], 'readonly', async s => {
    const [images, assets, config] = await Promise.all([result(s.images.getAll()),result(s.assets.getAll()),result(s.meta.get('settings'))]);
    const map = new Map(assets.map(a=>[a.id,a.blob]));
    return {settings:{...defaults,...config?.value},images:images.sort((a,b)=>a.order-b.order).map(i=>({...i,blob:map.get(i.id)}))};
  });
}
export async function digest(blob) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())), b=>b.toString(16).padStart(2,'0')).join('');
}
export function normalizeSettings(value) {
  const normalized = {...defaults};
  for (const [key, values] of Object.entries({mode:['sequential','random'],appearance:['day','night','auto'],fit:['cover','contain'],effect:['crossfade','zoom','wipe','wipe-crossfade','black','random']})) if(values.includes(value?.[key])) normalized[key]=value[key];
  for (const key of ['slideshow','hdr']) if(typeof value?.[key]==='boolean') normalized[key]=value[key];
  for (const [key,min,max] of [['minDelay',3,86400],['maxDelay',3,86400],['duration',.2,30]]) if(Number.isFinite(value?.[key])) normalized[key]=Math.min(max,Math.max(min,value[key]));
  normalized.maxDelay=Math.max(normalized.minDelay,normalized.maxDelay);
  return normalized;
}
export async function makeBackup() {
  const data = await snapshot();
  if(data.images.some(i=>!i.blob)) throw new Error('An original file is missing. Backup stopped; the vault has not been changed.');
  const metadata = {format:'still-v1',settings:data.settings,images:data.images.map(({blob,...i})=>({...i,size:blob.size,type:blob.type}))};
  const header = new TextEncoder().encode(JSON.stringify(metadata));
  const prefix = new Uint8Array(8); prefix.set([83,84,73,76]); new DataView(prefix.buffer).setUint32(4,header.length);
  return new Blob([prefix,header,...data.images.map(i=>i.blob)],{type:'application/octet-stream'});
}
export async function readBackup(file) {
  const prefix = await file.slice(0,8).arrayBuffer();
  if(prefix.byteLength!==8 || new TextDecoder().decode(prefix.slice(0,4))!=='STIL') throw new Error('Not a Still backup.');
  const length=new DataView(prefix).getUint32(4);
  if(length>16*1024*1024 || length+8>file.size) throw new Error('Invalid backup header.');
  const meta=JSON.parse(await file.slice(8,8+length).text());
  if(meta.format!=='still-v1' || !Array.isArray(meta.images)) throw new Error('Unsupported backup format.');
  let offset=8+length; const images=[]; const ids=new Set();
  for(const i of meta.images) {
    if(!Number.isSafeInteger(i.size) || i.size<=0 || offset+i.size>file.size || typeof i.name!=='string' || !/^[a-f0-9]{64}$/.test(i.id) || ids.has(i.id)) throw new Error('Damaged backup metadata.');
    const blob=file.slice(offset,offset+i.size,typeof i.type==='string'?i.type:''); offset+=i.size;
    if(await digest(blob)!==i.id) throw new Error('Backup checksum failed. Nothing has been restored.');
    ids.add(i.id); images.push({id:i.id,name:i.name,size:i.size,type:blob.type,width:i.width,height:i.height,night:i.night === true,blob});
  }
  if(offset!==file.size) throw new Error('Unexpected backup data.');
  return {images,settings:normalizeSettings(meta.settings)};
}
export function restoreBackup(data) {
  return transact(['images','assets','meta'], 'readwrite', async s=> {
    const existing=await result(s.images.getAll()); let order=Math.max(-1,...existing.map(i=>i.order))+1;
    for(const {blob,...i} of data.images) {
      if(!existing.some(e=>e.id===i.id)) s.images.put({...i,order:order++});
      // A verified backup also repairs missing or damaged assets already in the library.
      s.assets.put({id:i.id,blob});
    }
    s.meta.put({id:'settings',value:normalizeSettings(data.settings)});
  });
}
