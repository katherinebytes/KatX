import './vendor/material.js';
import * as vault from './db.js';
const $ = id=>document.getElementById(id);
let settings={...vault.defaults}, images=[], current=null, timer, active=false, queue=Promise.resolve(), noticeTimer, keyboardOpen=false;
const thumbnailURLs=new Map();
const channel=new BroadcastChannel('still-vault');
let pointer={x:-1,y:-1};
document.addEventListener('pointermove',event=>{pointer={x:event.clientX,y:event.clientY};});
let settingsRevision=0;
const fields=['appearance','mode','fit','slideshow','minDelay','maxDelay','effect','duration','hdr'];
function notice(message,error=false) {
  clearTimeout(noticeTimer); $('notice').textContent=message; $('notice').classList.toggle('error',error); $('notice').hidden=false;
  if(!error) noticeTimer=setTimeout(()=>$('notice').hidden=true,6000);
}
function enqueue(job) { clearTimeout(timer); queue=queue.then(job).catch(error=>notice(error.message || 'An operation failed. Your saved images have not been reset.',true)).finally(schedule); return queue; }
function panel(open,keyboard=false,focus=keyboard) {
  keyboardOpen=keyboard && open;
  $('reveal').classList.toggle('open',open); $('panel').inert=!open; $('toggle').setAttribute('aria-expanded',String(open));
  if(open && focus) $('close').focus();
}
$('reveal').addEventListener('pointerenter',()=>panel(true,keyboardOpen,false));
$('reveal').addEventListener('pointerleave',()=>{if(!keyboardOpen && !document.body.classList.contains('preview'))panel(false);});
$('toggle').onclick=()=>panel(true,true);
$('close').onclick=()=>{panel(false);$('toggle').blur();};
if (location.hash === '#wallpaper-settings') panel(true, true);
document.addEventListener('keydown',event=> {
  if(event.key==='Escape'){panel(false);document.activeElement?.blur();}
  if(event.key.toLowerCase()==='s' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.composedPath().some(node=>['INPUT','SELECT','TEXTAREA','MD-OUTLINED-TEXT-FIELD','MD-OUTLINED-SELECT'].includes(node?.tagName))) {event.preventDefault();panel(!$('reveal').classList.contains('open'),true);}
  if(event.key==='Tab' && $('reveal').classList.contains('open')) keyboardOpen=true;
});
for(const button of ['firstUpload','upload']) $(button).onclick=()=>$('files').click();
$('import').onclick=()=>$('backupFile').click();
const darkMedia=matchMedia('(prefers-color-scheme: dark)');
const nightOnly=()=>settings.appearance==='night' || (settings.appearance==='auto' && darkMedia.matches);
const eligible=()=>nightOnly()?images.filter(image=>image.night === true):images;
function applySettings() {
  for(const key of fields) { if($(key).localName==='md-switch') $(key).selected=settings[key]; else $(key).value=settings[key]; }
  document.body.classList.toggle('sdr',!settings.hdr);
  for(const image of $('stage').children) image.style.objectFit=settings.fit;
  $('test').disabled=eligible().length<2;
  $('testHint').hidden=eligible().length>=2;
  $('timing').hidden=!settings.slideshow;
  $('slideshow').disabled=eligible().length<2;
  $('downloadWallpapers').disabled=images.length===0;
  updateHDR();
}
const hdrMedia=matchMedia('(dynamic-range: high)');
function updateHDR() { $('hdrStatus').textContent=!settings.hdr?'Standard brightness requested':hdrMedia.matches?'HDR display detected · Compatible originals render natively':'HDR enabled · Display currently reports SDR'; }
hdrMedia.addEventListener('change',updateHDR);
for(const key of fields) $(key).addEventListener('change',()=> {
  const previous={...settings};
  const proposed=Object.fromEntries(fields.map(field=>[field,$(field).localName==='md-switch'?$(field).selected:$(field).type==='number'?Number($(field).value):$(field).value]));
  const updated=vault.normalizeSettings(proposed), revision=++settingsRevision;
  // Reflect each edit immediately; an older disk write must not overwrite a newer edit in the controls.
  settings=updated;applySettings();
  enqueue(async()=>{try{await vault.saveSettings(updated);channel.postMessage('changed');if(key==='appearance'){await refresh();await reconcile();}}catch(error){if(revision===settingsRevision){settings=previous;applySettings();}throw error;}});
});
async function decode(blob) {
  const url=URL.createObjectURL(blob), image=new Image(); image.src=url; image.className='wallpaper';image.alt='';image.style.objectFit=settings.fit;
  try{await image.decode();return {image,url};}catch{URL.revokeObjectURL(url);throw new Error('Chrome cannot decode this image. Try JPEG, PNG, WebP or AVIF.');}
}
function destroy(layer) { if(!layer)return;layer.image.remove();URL.revokeObjectURL(layer.url); }
async function show(record,transition=false,preview=false) {
  if(current?.id===record.id)return;
  const blob=await vault.getAsset(record.id);
  if(!blob)throw new Error(`The original for “${record.name}” could not be read. Restore a backup; no images have been deleted.`);
  const next={...await decode(blob),id:record.id};
  const old=current; let effect=settings.effect;
  if(effect==='random')effect=['crossfade','zoom','wipe','wipe-crossfade','black'][vault.randomIndex(5)];
  active=true;
  try {
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:settings.duration*1000;
    if(preview)document.body.classList.add('preview');
    next.image.style.zIndex='2';$('stage').append(next.image);
    if(old)old.image.style.zIndex='1';
    if(transition && old && duration) {
      const options={duration,easing:'ease-in-out',fill:'forwards'};
      if(effect==='black'){
        next.image.style.opacity='0';
        await old.image.animate([{opacity:1},{opacity:0}],{...options,duration:duration/2}).finished;
        await next.image.animate([{opacity:0},{opacity:1}],{...options,duration:duration/2}).finished;
        next.image.style.opacity='1';
      } else if(effect==='wipe-crossfade') {
        const directions=[
          {direction:'right', start:'100% 0%', end:'0% 0%'},
          {direction:'left', start:'0% 0%', end:'100% 0%'},
          {direction:'bottom', start:'0% 100%', end:'0% 0%'},
          {direction:'top', start:'0% 0%', end:'0% 100%'},
          {direction:'bottom right', start:'100% 100%', end:'0% 0%'},
          {direction:'bottom left', start:'0% 100%', end:'100% 0%'},
          {direction:'top right', start:'100% 0%', end:'0% 100%'},
          {direction:'top left', start:'0% 0%', end:'100% 100%'},
        ];
        const {direction,start,end}=directions[vault.randomIndex(directions.length)];
        next.image.style.maskImage=`linear-gradient(to ${direction}, black 33.333%, transparent 66.667%)`;
        next.image.style.maskSize='300% 300%';
        next.image.style.maskRepeat='no-repeat';
        await next.image.animate([{maskPosition:start,opacity:0},{maskPosition:end,opacity:1}],options).finished;
        next.image.style.maskImage='';
        next.image.style.maskSize='';
        next.image.style.maskRepeat='';
      } else {
        const frames=effect==='wipe'?[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}]:effect==='zoom'?[{opacity:0,transform:'scale(1.06)'},{opacity:1,transform:'scale(1)'}]:[{opacity:0},{opacity:1}];
        await next.image.animate(frames,options).finished;
      }
    }
    next.image.getAnimations().forEach(animation=>animation.cancel());
    current=next;destroy(old);$('welcome').hidden=true;updateSelection();
  } catch(error) {destroy(next);if(old){old.image.getAnimations().forEach(a=>a.cancel());old.image.style.opacity='1';}throw error;}
  finally {
    active=false;document.body.classList.remove('preview');
    if(preview && !keyboardOpen && !$('reveal').contains(document.elementFromPoint(pointer.x,pointer.y))) panel(false);
  }
}
function updateSelection(){for(const tile of $('library').children)tile.classList.toggle('selected',tile.dataset.id===current?.id);}
const observer=new IntersectionObserver(entries=> {
  for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);void loadThumbnail(entry.target);}
},{root:$('library'),rootMargin:'150px'});
async function loadThumbnail(tile) {
  try {
    const blob=await vault.getAsset(tile.dataset.id);if(!blob || !tile.isConnected)return;
    const url=URL.createObjectURL(blob);thumbnailURLs.set(tile.dataset.id,url);const image=tile.querySelector('img');image.src=url;
  }catch{/* A thumbnail failure must never mutate the stored original. */}
}
async function refresh() {
  images=await vault.listImages();
  observer.disconnect();for(const url of thumbnailURLs.values())URL.revokeObjectURL(url);thumbnailURLs.clear();$('library').replaceChildren();
  images.forEach((record,index)=> {
    const tile=document.createElement('div');tile.className='tile';tile.dataset.id=record.id;
    const view=document.createElement('button');view.className='view';view.title=record.name;view.setAttribute('aria-label',`Show ${record.name}`);
    const image=document.createElement('img');image.alt=record.name;image.loading='lazy';view.append(image);
    view.disabled=nightOnly() && !record.night;
    view.onclick=()=>enqueue(async()=>{if(nightOnly() && !record.night)return;await show(record,true);await vault.setCursor(record.id);});
    const moon=document.createElement('button');moon.className='night';moon.type='button';moon.setAttribute('aria-label',`${record.night?'Unmark':'Mark'} ${record.name} as a night image`);moon.setAttribute('aria-pressed',String(record.night === true));moon.title=record.night?'Remove from Night':'Mark for Night';
    moon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.2 15.3A8.5 8.5 0 0 1 8.7 4.8 8.5 8.5 0 1 0 19.2 15.3Z"/></svg>';
    moon.onclick=()=>enqueue(async()=>{await vault.setImageNight(record.id,!record.night);await refresh();channel.postMessage('changed');await reconcile();});
    const remove=document.createElement('button');remove.className='remove';remove.textContent='×';remove.setAttribute('aria-label',`Remove ${record.name}`);
    remove.onclick=()=>{if(confirm(`Remove “${record.name}” from your wallpapers? This deletes the saved copy in Still.`))enqueue(async()=>{
      await vault.removeImage(record.id);channel.postMessage('changed');await refresh();
      if(!nightOnly() && current?.id===record.id && images.length)await show(images[0],true);
      await reconcile();
    });};
    tile.append(view,moon,remove);
    for(const [direction,label,sign] of [[-1,'Move earlier','←'],[1,'Move later','→']]) {
      const move=document.createElement('button');move.className=`move ${direction<0?'up':'down'}`;move.textContent=sign;move.setAttribute('aria-label',`${label}: ${record.name}`);move.disabled=direction<0?index===0:index===images.length-1;
      move.onclick=()=>enqueue(async()=>{await vault.moveImage(record.id,direction);await refresh();channel.postMessage('changed');});tile.append(move);
    }
    $('library').append(tile);observer.observe(tile);
  });
  $('count').textContent=`${images.length} image${images.length===1?'':'s'}`;
  $('storageDetail').textContent=`${formatBytes(images.reduce((sum,image)=>sum+image.size,0))} · Original files · No expiry`;
  updateSelection();applySettings();
}
function formatBytes(bytes){if(bytes<1024*1024)return `${(bytes/1024).toFixed(1)} KB`;if(bytes<1024**3)return `${(bytes/1024**2).toFixed(1)} MB`;return `${(bytes/1024**3).toFixed(2)} GB`;}
async function prepareFiles(files) {
  const records=[];const failures=[];
  for(const file of files) {
    try {
      const decoded=await decode(file);const {naturalWidth:width,naturalHeight:height}=decoded.image;destroy(decoded);
      records.push({id:await vault.digest(file),name:file.name,size:file.size,type:file.type,width,height,blob:file});
    }catch{failures.push(file.name);}
  }
  return {records,failures};
}
$('files').onchange=()=> {
  const files=Array.from($('files').files);$('files').value='';if(!files.length)return;
  enqueue(async()=> {
    $('upload').disabled=true;notice('Saving original images…');
    try {
      const {records,failures}=await prepareFiles(files);const added=await vault.addImages(records);await refresh();channel.postMessage('changed');
      if(!current)await reconcile();
      notice(`${added} image${added===1?'':'s'} saved.${failures.length?` Chrome could not decode: ${failures.join(', ')}. Those files were not added.`:''}`,!!failures.length);
    } finally {$('upload').disabled=false;}
  });
};
async function randomNext(preview=false) {
  const candidates=eligible().filter(image=>image.id!==current?.id);
  // Try every other original before reporting a failure; keep the existing wallpaper throughout.
  const failures=[];
  while(candidates.length) {
    const [record]=candidates.splice(vault.randomIndex(candidates.length),1);
    try {await show(record,true,preview);return;}catch(error){failures.push(error.message);}
  }
  if(failures.length)throw new Error(failures[0]);
}
$('test').onclick=()=>enqueue(()=>randomNext(true));
function schedule() {
  clearTimeout(timer);
  if(!settings.slideshow || eligible().length<2 || document.hidden || active)return;
  const seconds=settings.minDelay+Math.random()*(settings.maxDelay-settings.minDelay);
  timer=setTimeout(()=>enqueue(()=>randomNext()),seconds*1000);
}
document.addEventListener('visibilitychange',schedule);
$('downloadWallpapers').onclick=()=>enqueue(async()=> {
  const button=$('downloadWallpapers');button.disabled=true;
  try {
    const snapshot=await vault.snapshot();
    if(!snapshot.images.length){notice('No wallpapers to download.');return;}
    if(snapshot.images.some(image=>!image.blob))throw new Error('An original file is missing. No wallpapers were downloaded.');
    const now=new Date(), pad=n=>String(n).padStart(2,'0');
    const folder=`KatXWallpapers-${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}-${String(now.getMilliseconds()).padStart(3,'0')}`;
    let completed=0;
    for(const image of snapshot.images) {
      notice(`Downloading wallpapers: ${completed} of ${snapshot.images.length}…`);
      const url=URL.createObjectURL(image.blob);
      try {
        const name=(image.name || 'wallpaper').replace(/[\\/\x00-\x1f<>:"|?*]/g,'_').replace(/[. ]+$/g,'') || 'wallpaper';
        const id=await chrome.downloads.download({url,filename:`${folder}/${name}`,conflictAction:'uniquify',saveAs:false});
        await new Promise((resolve,reject)=>{
          const check=item=>{if(item?.state==='complete'){cleanup();resolve();}else if(item?.state==='interrupted'){cleanup();reject(new Error(item.error || 'Download interrupted'));}};
          const changed=delta=>{if(delta.id===id && delta.state)check({state:delta.state.current,error:delta.error?.current});};
          const cleanup=()=>chrome.downloads.onChanged.removeListener(changed);
          chrome.downloads.onChanged.addListener(changed);
          chrome.downloads.search({id}).then(items=>check(items[0])).catch(error=>{cleanup();reject(error);});
        });
        completed++;
      } catch(error) {throw new Error(`Downloaded ${completed} of ${snapshot.images.length} wallpapers. ${error.message}`);}
      finally {URL.revokeObjectURL(url);}
    }
    notice(`Downloaded ${completed} wallpaper${completed===1?'':'s'} to ${folder}.`);
  } finally {button.disabled=images.length===0;}
});
$('export').onclick=()=>enqueue(async()=> {
  notice('Preparing original-quality backup…');
  const blob=await vault.makeBackup();const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=`Still-backup-${new Date().toISOString().slice(0,10)}.still`;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);notice('Backup exported. Keep it somewhere safe.');
});
$('backupFile').onchange=()=> {
  const file=$('backupFile').files[0];$('backupFile').value='';if(!file)return;
  enqueue(async()=> {
    notice('Verifying backup checksums…');const data=await vault.readBackup(file);
    for(const record of data.images)destroy(await decode(record.blob));
    await vault.restoreBackup(data);settings=await vault.getSettings();await refresh();channel.postMessage('changed');
    await reconcile();notice('Backup restored. Existing wallpapers kept.');
  });
};
async function reconcile() {
  const candidates=eligible();
  $('welcomeMessage').textContent=nightOnly() && images.length && !candidates.length?'Mark an image with the moon to show it at night':'Choose images for your new tabs';
  if(current && candidates.some(image=>image.id===current.id))return;
  if(!candidates.length){destroy(current);current=null;$('welcome').hidden=false;updateSelection();return;}
  const selected=await vault.chooseOpeningImage(nightOnly());
  let failure;
  for(const record of [selected,...candidates.filter(i=>i.id!==selected?.id)].filter(Boolean)) {
    try {await show(record);return;} catch(error){failure=error;}
  }
  destroy(current);current=null;$('welcome').hidden=false;updateSelection();if(failure)throw failure;
}
darkMedia.addEventListener('change',()=>{if(settings.appearance==='auto')enqueue(async()=>{await refresh();await reconcile();});});
channel.onmessage=()=>enqueue(async()=>{settings=vault.normalizeSettings(await vault.getSettings());await refresh();if(!nightOnly() && images.length && (!current || !images.some(i=>i.id===current.id)))await show(images[0]);await reconcile();});
window.addEventListener('pagehide',()=>{clearTimeout(timer);channel.close();});
async function start() {
  try {
    await vault.openDB();
    // Material selects need their slotted options before applying saved values on a fresh tab.
    await Promise.all(Array.from(document.querySelectorAll('md-outlined-select'), async select => {
      await select.updateComplete;
      await select.shadowRoot.querySelector('md-menu').updateComplete;
    }));
    settings=vault.normalizeSettings(await vault.getSettings());await refresh();
    const selected=await vault.chooseOpeningImage(nightOnly());
    if(selected) {
      const candidates=[selected,...eligible().filter(i=>i.id!==selected.id)];let failure;
      for(const record of candidates) {try{await show(record);if(failure)notice('One image could not be displayed. Showing another saved original; nothing was deleted.',true);break;}catch(error){failure=error;}}
      if(!current){$('welcome').hidden=false;throw failure;}
    }else { $('welcome').hidden=false; if(nightOnly() && images.length)$('welcomeMessage').textContent='Mark an image with the moon to show it at night'; }
    // The manifest permission is the primary eviction protection. Persistence is an additional request.
    let persistent=false;try{persistent=await navigator.storage.persist();}catch{}
    let unlimited=false;try{unlimited=await chrome.permissions.contains({permissions:['unlimitedStorage']});}catch{}
    $('storageStatus').textContent=unlimited?'Protected extension storage':persistent?'Persistent storage granted':'Preview storage · Install extension for protection';
    schedule();
  }catch(error) {
    $('welcome').hidden=false;$('storageStatus').textContent='Vault needs attention';notice(`${error.message} Your vault has not been reset. Reload to retry.`,true);
  }
}
start();
