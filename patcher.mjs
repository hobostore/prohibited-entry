import { showReleaseVersion } from './release-version.mjs';
const $=id=>document.getElementById(id);
const form=$('patch-form'),rom=$('rom-file'),patch=$('patch-file'),apply=$('apply-patch'),
  status=$('patch-status'),bar=$('patch-progress'),save=$('save-rom');
let release=null,worker=null,url=null,busy=false;
function message(s,state=''){status.textContent=s;status.dataset.state=state;}
function clearOutput(){if(url)URL.revokeObjectURL(url);url=null;save.hidden=true;save.removeAttribute('href');bar.value=0}
function update(){rom.disabled=busy;patch.disabled=busy;apply.disabled=busy||!release||!rom.files.length||(!release.patch.url&&!patch.files.length);}
function finish(){if(worker){worker.terminate();worker=null}busy=false;update()}
function fail(s){clearOutput();message(s,'error');finish()}
function selected(){clearOutput();message('Select the clean ROM and matching patch, then apply.');update()}
rom.addEventListener('change',selected);patch.addEventListener('change',selected);
try{
  if(!window.isSecureContext||!crypto.subtle||!window.Worker) throw Error('This browser does not support secure local patching. Try an up-to-date Chrome or Firefox over HTTPS.');
  const response=await fetch('./release.json',{cache:'no-cache'});
  if(!response.ok)throw Error('Release information is unavailable. Please refresh.');
  release=await response.json();
  if(!release?.source?.sha256||!release?.patch?.sha256||!release?.target?.sha256) throw Error('Release information is incomplete.');
  showReleaseVersion(release);
  if(release.patch.url){$('local-patch').hidden=true;patch.required=false;$('hosted-patch').hidden=false;}
  $('patch-details').textContent=release.patch.filename+' · '+release.version+' '+release.channel;
  message('Choose your clean backup and '+(release.patch.url?'apply the official patch.':'the matching extracted BPS patch.'));
  update();
}catch(e){release=null;showReleaseVersion(null);fail(e.message)}
form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy||apply.disabled||!release)return;
  clearOutput();busy=true;update();
  try{
    const file=rom.files[0];
    if(!file||file.size!==release.source.sizeBytes)throw Error('Wrong ROM size. Select the untouched 32 MiB USA Rev 1 .z64 file.');
    let patchBuffer;
    if(release.patch.url){
      message('Downloading official patch…');
      const patchURL=new URL(release.patch.url,new URL('./release.json',location.href));
      if(patchURL.origin!==location.origin)throw Error('Invalid official patch location.');
      const response=await fetch(patchURL);
      if(!response.ok)throw Error('Official patch download failed. Try again.');
      patchBuffer=await response.arrayBuffer();
    }else{
      const local=patch.files[0];
      if(!local||local.size!==release.patch.sizeBytes)throw Error('Wrong patch size. Extract the BPS file from the matching release ZIP.');
      message('Reading files on this device…');
      patchBuffer=await local.arrayBuffer();
    }
    if(patchBuffer.byteLength!==release.patch.sizeBytes)throw Error('Patch download size does not match the release.');
    const romBuffer=await file.arrayBuffer();
    worker=new Worker('./patch-worker.mjs',{type:'module'});
    worker.onerror=()=>fail('The browser could not run the patcher. Try refreshing or using another browser.');
    worker.onmessageerror=()=>fail('The browser could not return the patched file.');
    worker.onmessage=({data})=>{
      if(data.type==='progress'){bar.value=data.percent;message(data.message);}
      else if(data.type==='error'){fail(data.message);}
      else if(data.type==='ready'&&data.buffer instanceof ArrayBuffer&&data.buffer.byteLength===release.target.sizeBytes){
        url=URL.createObjectURL(new Blob([data.buffer],{type:'application/octet-stream'}));
        save.href=url;save.download=release.outputFilename;save.hidden=false;bar.value=100;
        message('Verified. Tap Download Patched ROM to save '+release.outputFilename+'.','ready');finish();
      }else fail('No verified output was returned.');
    };
    worker.postMessage({rom:romBuffer,patch:patchBuffer,release},[romBuffer,patchBuffer]);
  }catch(e){fail(e.message||'Patching failed. Please retry.')}
});
window.addEventListener('pagehide',()=>{clearOutput();finish();});
window.addEventListener('pageshow',event=>{if(event.persisted&&release){message('Select your files and apply the patch.');update();}});
