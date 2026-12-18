const {chromium, executablePath, extensionId}=require('./browser-runtime.cjs');
const fs=require('node:fs'); const path=require('node:path'); const crypto=require('node:crypto'); const assert=require('node:assert/strict');
const os=require('node:os');
const root=path.resolve(__dirname,'..');const extension=path.join(root,'extension');const profile=fs.mkdtempSync(path.join(os.tmpdir(),'katx-still-'));const artifacts=path.join(__dirname,'artifacts');
const id=extensionId(extension);
const url=`chrome-extension://${id}/newtab.html`;
fs.mkdirSync(artifacts,{recursive:true});
const errors=[];const reports=[];
let context;
async function launch(){context=await chromium.launchPersistentContext(profile,{executablePath,downloadsPath:path.join(profile,'downloads'),headless:true,viewport:{width:1440,height:960},args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));return context;}
async function newPage(){const page=await context.newPage();await page.goto(url);await page.waitForFunction(()=>document.getElementById('storageStatus').textContent==='Protected extension storage');return page;}
async function db(page,body,arg){return page.evaluate(new Function(`return async function(arg) { const vault = await import("./db.js"); ${body} }`)(),arg);}
async function selectMaterial(page,id,value) {
  await page.locator('#'+id).click();
  await page.locator('#'+id+' md-select-option[value="'+value+'"]').click();
}
async function selected(page){return page.locator('.tile.selected').getAttribute('data-id');}
function report(message){reports.push(message);console.log('PASS',message);}
function fixture(name,top,bottom){const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="1920" height="1080" fill="url(#g)"/><circle cx="1360" cy="270" r="90" fill="#eadbb6" opacity=".85"/><path d="M0 680L350 360L680 740L1060 320L1460 760L1920 500V1080H0Z" fill="#293e44"/><path d="M0 850L500 590L1020 890L1570 640L1920 820V1080H0Z" fill="#182f34"/><path d="M0 980L760 760L1220 1080H0Z" fill="#10242a"/></svg>`;return {name,mimeType:'image/svg+xml',buffer:Buffer.from(svg)};}
(async()=>{
 try{
  // Playwright's default download interception flattens subfolders and replaces filenames.
  const downloadsDir = path.join(profile,'downloads');
  fs.mkdirSync(path.join(profile,'Default'));
  fs.mkdirSync(downloadsDir);
  fs.writeFileSync(path.join(profile,'Default','Preferences'),JSON.stringify({
    download: { default_directory: downloadsDir, prompt_for_download: false }
  }));
  await launch();let page=await newPage();
  assert.equal(await page.locator('#welcome').evaluate(e=>getComputedStyle(e).backgroundImage),'none');
  assert.equal(await page.locator('#panel').evaluate(e=>getComputedStyle(e).backgroundImage),'none');
  assert(await page.locator('md-filled-button button').count()>0);
  assert(await page.locator('#welcome').isVisible());report('Real unpacked extension loads with unlimitedStorage granted');
  const files=[fixture('Dusk.svg','#304956','#bca78d'),fixture('Blue.svg','#152b56','#719cba'),fixture('Green.svg','#143e38','#bfd1a4')];
  await page.locator('#files').setInputFiles(files);await page.waitForFunction(()=>document.querySelectorAll('.tile').length===3 && document.querySelector('.wallpaper'));
  const records=await db(page,'return await vault.listImages();');
  const hashes=files.map(f=>crypto.createHash('sha256').update(f.buffer).digest('hex'));
  assert.deepEqual(records.map(i=>i.id),hashes);
  assert.equal(await db(page,'return await vault.digest(await vault.getAsset(arg));',hashes[0]),hashes[0]);report('Uploads commit metadata and byte-identical original blobs');
  await page.mouse.move(10,10);await page.waitForTimeout(250);assert.equal(await page.locator('#panel').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  await page.locator('#notice').waitFor({state:'hidden'});
  await page.screenshot({path:path.join(artifacts,'wallpaper-only.png')});
  await page.mouse.move(1410,930);await page.waitForFunction(()=>getComputedStyle(document.getElementById('panel')).opacity==='1');assert(await page.locator('#panel').isVisible());
  await page.screenshot({path:path.join(artifacts,'controls.png')});
  await page.mouse.move(10,10);await page.waitForTimeout(250);assert.equal(await page.locator('#panel').evaluate(e=>getComputedStyle(e).visibility),'hidden');
  await page.keyboard.press('s');assert.equal(await page.locator('#panel').getAttribute('inert'),null);await page.keyboard.press('Escape');report('Hover reveal, pointer exit and keyboard controls work');
  const cdp = await context.browser().newBrowserCDPSession();
  await cdp.send('Browser.setDownloadBehavior', {behavior:'default'});
  await page.keyboard.press('s');await page.locator('#downloadWallpapers').click();
  await page.waitForFunction(()=>document.getElementById('notice').textContent.startsWith('Downloaded 3 wallpapers to '));
  const downloads=await page.evaluate(()=>chrome.downloads.search({}));
  const wallpaperDownloads=downloads.filter(item=>item.filename.includes('KatXWallpapers-'));
  assert.equal(wallpaperDownloads.length,3);
  assert(wallpaperDownloads.every(item => path.dirname(path.dirname(item.filename)) === downloadsDir));
  await cdp.send('Browser.setDownloadBehavior', {behavior:'allowAndName',downloadPath:downloadsDir,eventsEnabled:true});
  assert.equal(new Set(wallpaperDownloads.map(item=>path.dirname(item.filename))).size,1);
  for(const item of wallpaperDownloads){const original=files.find(file=>file.name===path.basename(item.filename));assert(original);assert.deepEqual(fs.readFileSync(item.filename),original.buffer);}
  await page.keyboard.press('Escape');report('Wallpaper download saves every original unchanged in one dated folder');
  await page.locator('#files').setInputFiles([files[0]]);await page.waitForFunction(()=>document.getElementById('notice').textContent.startsWith('0 images saved'));assert.equal(await page.locator('.tile').count(),3);report('Duplicate files are not stored twice');
  const large=await db(page,'const blob=new Blob([arg,"<!--","x".repeat(12*1024*1024),"-->"],{type:"image/svg+xml"});const id=await vault.digest(blob);await vault.addImages([{id,name:"large.svg",size:blob.size,type:blob.type,blob}]);const saved=await vault.getAsset(id);const valid=saved.size>10*1024*1024 && await vault.digest(saved)===id;await vault.removeImage(id);return valid;',files[0].buffer.toString());assert(large);report('Original larger than 10 MB saves intact under unlimitedStorage');
  const first=await selected(page);const p2=await newPage();const second=await selected(p2);const p3=await newPage();const third=await selected(p3);assert.equal(new Set([first,second,third]).size,3);report('Each new page advances through sequential order');
  const choices=await db(page,'return await Promise.all(Array.from({length:6},()=>vault.chooseOpeningImage().then(i=>i.id)));');assert.deepEqual(choices,[hashes[0],hashes[1],hashes[2],hashes[0],hashes[1],hashes[2]]);report('Concurrent opening transactions cannot lose cursor updates');
  await page.bringToFront();await page.keyboard.press('s');
  await page.locator('#duration').locator('input').fill('0.2');await page.locator('#duration').dispatchEvent('change');
  for(const effect of ['crossfade','zoom','wipe','wipe-crossfade','black','random']){
    await selectMaterial(page,'effect',effect);
    await page.waitForFunction(async expected => (await (await import('./db.js')).getSettings()).effect === expected, effect);
    if(effect==='wipe-crossfade') {
      const backedUp = await db(page,'return (await vault.readBackup(await vault.makeBackup())).settings.effect;');
      assert.equal(backedUp, effect);
    }
    const before=await selected(page);await page.locator('#test').click();
    if(effect==='wipe-crossfade') {
      await page.waitForFunction(() => [...document.querySelectorAll('.wallpaper')].some(image => image.style.maskImage.includes('linear-gradient')));
      const mask = await page.locator('.wallpaper').last().evaluate(image => ({
        gradient: getComputedStyle(image).maskImage,
        keyframes: image.getAnimations()[0].effect.getKeyframes(),
      }));
      assert.match(mask.gradient, /linear-gradient/);
      assert.notEqual(mask.keyframes[0].maskPosition, mask.keyframes[1].maskPosition);
    }
    await page.waitForFunction(previous=>{const t=document.querySelector('.tile.selected');return t?.dataset.id!==previous && !document.body.classList.contains('preview') && document.querySelectorAll('.wallpaper').length===1;},before);
    assert.equal(await page.locator('.wallpaper').evaluate(e=>e.getAnimations().length),0);
    if(effect==='wipe-crossfade') assert.equal(await page.locator('.wallpaper').evaluate(e=>getComputedStyle(e).maskImage),'none');
  }report('All transitions and mixed effects complete and release old layers');
  await selectMaterial(page,'effect','wipe-crossfade');
  await page.waitForFunction(async()=> (await (await import('./db.js')).getSettings()).effect==='wipe-crossfade');
  await page.evaluate(() => {
    const originalRandom = crypto.getRandomValues.bind(crypto);
    const originalAnimate = Element.prototype.animate;
    window.wipeDirections = [];
    window.wipeRandom = [];
    crypto.getRandomValues = values => {
      if (window.wipeRandom.length) { values[0] = window.wipeRandom.shift(); return values; }
      return originalRandom(values);
    };
    Element.prototype.animate = function(keyframes, options) {
      if (this.classList.contains('wallpaper') && this.style.maskImage) {
        window.wipeDirections.push({gradient:this.style.maskImage, start:keyframes[0].maskPosition, end:keyframes[1].maskPosition});
      }
      return originalAnimate.call(this, keyframes, options);
    };
    window.restoreWipeTest = () => { crypto.getRandomValues = originalRandom; Element.prototype.animate = originalAnimate; };
  });
  for(let index=0;index<8;index++) {
    await page.evaluate(direction => { window.wipeRandom = [0, direction]; }, index);
    await page.locator('#test').click();
    await page.waitForFunction(count => window.wipeDirections.length===count && !document.body.classList.contains('preview') && document.querySelectorAll('.wallpaper').length===1,index+1);
  }
  const directions=await page.evaluate(() => {window.restoreWipeTest();return window.wipeDirections;});
  assert.equal(new Set(directions.map(direction=>direction.gradient)).size,8);
  assert(directions.every(direction=>direction.start!==direction.end));
  report('Fuzzy wipe can enter from all four sides and four corners');
  await page.keyboard.press('Escape');
  await page.mouse.move(10,10);
  await page.waitForFunction(()=>getComputedStyle(document.getElementById('panel')).visibility==='hidden');
  await page.mouse.move(1410,930);await page.waitForFunction(()=>getComputedStyle(document.getElementById('panel')).visibility==='visible');
  await page.locator('#test').click();await page.waitForFunction(()=>document.body.classList.contains('preview'));await page.mouse.move(10,10);
  await page.waitForFunction(()=>!document.body.classList.contains('preview') && getComputedStyle(document.getElementById('panel')).visibility==='hidden');
  await page.keyboard.press('s');report('Preview restores hover behavior when pointer leaves the controls');
  await selectMaterial(page,'mode','random');await page.waitForFunction(async()=>{const v=await import('./db.js');return (await v.getSettings()).mode==='random';});
  const random=await db(page,'return await Promise.all(Array.from({length:30},()=>vault.chooseOpeningImage().then(i=>i.id)));');assert(random.every((i,n)=>!n || i!==random[n-1]));report('Random new tabs avoid immediate repeats');
  await page.locator('#slideshow').getByRole('switch').check();
  await page.locator('#minDelay').locator('input').fill('3');await page.locator('#minDelay').dispatchEvent('change');await page.locator('#maxDelay').locator('input').fill('3');await page.locator('#maxDelay').dispatchEvent('change');
  await page.waitForFunction(async()=>{const v=await import('./db.js');const s=await v.getSettings();return s.slideshow && s.minDelay===3 && s.maxDelay===3;});
  const beforeAuto=await selected(page);await page.waitForFunction(previous=>document.querySelector('.tile.selected')?.dataset.id!==previous,beforeAuto,{timeout:8000});await page.locator('#slideshow').getByRole('switch').uncheck();report('Random slideshow advances on the configured timer');
  await page.locator('#hdr').getByRole('switch').uncheck();await page.waitForFunction(()=>document.body.classList.contains('sdr'));await page.locator('#hdr').getByRole('switch').check();await page.waitForFunction(()=>!document.body.classList.contains('sdr'));report('HDR preference switches native rendering policy');
  await context.setOffline(true);await page.reload();await page.waitForFunction(()=>document.querySelector('.wallpaper'));assert.equal(await page.locator('.tile').count(),3);await context.setOffline(false);report('All images reload without network access');
  await page.keyboard.press('s');await page.locator('summary').click();const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();const download=await downloadPromise;const backupPath=path.join(artifacts,'roundtrip.still');await download.saveAs(backupPath);
  const verify=await db(page,'const b=await vault.makeBackup(); const data=await vault.readBackup(b); return {ids:data.images.map(i=>i.id),settings:data.settings};');assert.deepEqual(verify.ids,hashes);report('Exported backup contains all originals and validates checksums');
  const tamper=await db(page,'const b=await vault.makeBackup();const bytes=new Uint8Array(await b.arrayBuffer());bytes[bytes.length-1]^=1;try{await vault.readBackup(new Blob([bytes]));return false;}catch{return (await vault.listImages()).length===3;}');assert(tamper);report('Corrupt backup is rejected without modifying the vault');
  const rollback=await db(page,'try {await vault.transact(["images"],"readwrite",s=>{s.images.clear();throw new Error("simulated interruption");});}catch{}return (await vault.listImages()).length;');assert.equal(rollback,3);report('Interrupted transaction rolls back without clearing saved images');
  await db(page,'return vault.transact(["images","assets"],"readwrite",s=>{s.images.clear();s.assets.clear();});');await page.reload();await page.waitForFunction(()=>!document.getElementById('welcome').hidden);
  await page.locator('#backupFile').setInputFiles(backupPath);await page.waitForFunction(()=>document.querySelectorAll('.tile').length===3 && document.querySelector('.wallpaper'));report('Backup restore recovers originals and settings after library loss');
  await db(page,'await vault.saveSettings({...await vault.getSettings(),mode:"sequential",slideshow:false});await vault.setCursor(arg);',hashes[0]);
  await context.close();await launch();page=await newPage();await page.waitForFunction(()=>document.querySelector('.wallpaper'));assert.equal(await selected(page),hashes[1]);assert.equal(await page.locator('.tile').count(),3);assert.equal(await db(page,'return await vault.digest(await vault.getAsset(arg));',hashes[2]),hashes[2]);report('Full browser process restart preserves images, settings and sequential cursor');
  await db(page,'await vault.transact(["assets"],"readwrite",s=>s.assets.delete(arg));await vault.setCursor((await vault.listImages())[1].id);',hashes[2]);
  await page.reload();await page.waitForFunction(()=>document.querySelector('.wallpaper'));assert.equal(await page.locator('.tile').count(),3);assert(await page.locator('#notice').isVisible());assert((await page.locator('#notice').textContent()).includes('nothing was deleted'));report('Missing original falls back visibly without resetting the library');
  // Restore should repair missing assets even when metadata still exists.
  await page.locator('#backupFile').setInputFiles(backupPath);await page.waitForFunction(()=>document.getElementById('notice').textContent.startsWith('Backup restored'));
  assert.equal(await db(page,'return !!await vault.getAsset(arg);',hashes[2]),true);report('Restore repairs a missing original under existing metadata');
  assert.deepEqual(errors,[]);report('No uncaught page errors');
  fs.writeFileSync(path.join(artifacts,'results.json'),JSON.stringify({browser:context.browser()?.version(),extensionId:id,checks:reports,errors},null,2));
 }finally{await context?.close();fs.rmSync(profile,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
