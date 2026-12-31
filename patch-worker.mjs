import {verifiedPatch} from './bps.mjs';
self.onmessage=async({data:{rom,patch,release}})=>{
  try{
    const result=await verifiedPatch(new Uint8Array(rom),new Uint8Array(patch),release,
      (message,percent)=>self.postMessage({type:'progress',message,percent}));
    self.postMessage({type:'ready',buffer:result.buffer},[result.buffer]);
  }catch(error){
    self.postMessage({type:'error',message:error instanceof Error?error.message:'Patching failed.'});
  }
};
