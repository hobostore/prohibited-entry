// BPS1 implementation following the published format:
// https://floating.muncher.se/byuu/bps/bps_spec.html
const limits = 128 * 1024 * 1024;
const table = Uint32Array.from({length:256},(_,i)=>{
  for(let k=0;k<8;k++) i=(i>>>1)^((i&1)?0xedb88320:0);
  return i>>>0;
});
export function crc32(data){
  let c=0xffffffff;
  for(let i=0;i<data.length;i++) c=(c>>>8)^table[(c^data[i])&255];
  return (c^0xffffffff)>>>0;
}
export function applyBps(source,patch,expectedLength,progress=()=>{}){
  if(patch.length<19 || patch[0]!==66 || patch[1]!==80 || patch[2]!==83 || patch[3]!==49)
    throw Error('Invalid BPS header.');
  const end=patch.length-12, footer=new DataView(patch.buffer,patch.byteOffset,patch.byteLength);
  if(crc32(patch.subarray(0,patch.length-4))!==footer.getUint32(patch.length-4,true))
    throw Error('BPS patch checksum mismatch.');
  if(crc32(source)!==footer.getUint32(end,true)) throw Error('BPS source checksum mismatch.');
  let p=4;
  const readInt=()=>{
    let value=0,shift=1;
    for(let i=0;i<6;i++){
      if(p>=end) throw Error('Truncated BPS command.');
      const x=patch[p++];value+=(x&127)*shift;
      if(x&128) return value;
      shift*=128;value+=shift;
    }
    throw Error('BPS integer exceeds supported bounds.');
  };
  const signed=()=>{const n=readInt();return (n%2?-1:1)*Math.floor(n/2)};
  const sourceSize=readInt(),targetSize=readInt(),meta=readInt();
  if(sourceSize!==source.length) throw Error('BPS source size mismatch.');
  if(targetSize!==expectedLength || targetSize<1 || targetSize>limits) throw Error('BPS target size mismatch.');
  if(meta>end-p) throw Error('Invalid BPS metadata size.');
  p+=meta;
  const out=new Uint8Array(targetSize);
  let pos=0,sp=0,tp=0,last=0;
  while(p<end && pos<targetSize){
    const cmd=readInt(),mode=cmd%4,len=Math.floor(cmd/4)+1;
    if(len>targetSize-pos) throw Error('BPS target write exceeds bounds.');
    if(mode===0){
      if(pos+len>source.length) throw Error('BPS source read exceeds bounds.');
      out.set(source.subarray(pos,pos+len),pos);
    }else if(mode===1){
      if(len>end-p) throw Error('Truncated BPS literal.');
      out.set(patch.subarray(p,p+len),pos);p+=len;
    }else if(mode===2){
      sp+=signed();
      if(sp<0 || sp+len>source.length) throw Error('BPS source copy exceeds bounds.');
      out.set(source.subarray(sp,sp+len),pos);sp+=len;
    }else{
      tp+=signed();
      if(tp<0 || tp>=pos) throw Error('BPS target copy references unwritten data.');
      // Copy byte by byte when the source overlaps the output (BPS run-length semantics).
      if(tp+len<=pos) out.set(out.subarray(tp,tp+len),pos);
      else for(let i=0;i<len;i++) out[pos+i]=out[tp+i];
      tp+=len;
    }
    pos+=len;
    if(pos-last>=1024*1024){last=pos;progress(pos/targetSize);}
  }
  if(pos!==targetSize || p!==end) throw Error('BPS command stream has incorrect length.');
  if(crc32(out)!==footer.getUint32(end+4,true)) throw Error('BPS output checksum mismatch.');
  progress(1);
  return out;
}
const hex=async(data,algorithm)=>Array.from(new Uint8Array(await crypto.subtle.digest(algorithm,data)),v=>v.toString(16).padStart(2,'0')).join('');
const validN64=rom=>rom[0]===128 && rom[1]===55 && rom[2]===18 && rom[3]===64;
export async function verifiedPatch(source,patch,release,progress=()=>{}){
  if(source.length!==release.source.sizeBytes) throw Error('ROM size does not match the required clean backup.');
  if(!validN64(source)) throw Error('ROM does not match big-endian .z64 format. Renaming a file will not convert it.');
  progress('Checking ROM…',10);
  if(await hex(source,'SHA-1')!==release.source.sha1 || await hex(source,'SHA-256')!==release.source.sha256)
    throw Error('ROM does not match WWF No Mercy (USA) (Rev 1). Use an untouched .z64 backup.');
  progress('Checking patch…',25);
  if(patch.length!==release.patch.sizeBytes || await hex(patch,'SHA-256')!==release.patch.sha256)
    throw Error('Patch does not match this release. Extract the correct .bps file.');
  progress('Applying patch…',35);
  const result=applyBps(source,patch,release.target.sizeBytes,p=>progress('Applying patch…',35+Math.floor(p*45)));
  progress('Verifying output…',85);
  if(!validN64(result) || result.length!==release.target.sizeBytes || await hex(result,'SHA-256')!==release.target.sha256)
    throw Error('Output does not match the approved release. No file was produced.');
  progress('Verified and ready to save.',100);
  return result;
}
