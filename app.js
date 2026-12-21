const input=document.querySelector("#song-input");
const count=document.querySelector("#song-count");
const fileInput=document.querySelector("#audio-files");
const fileSummary=document.querySelector("#file-summary");
const list=document.querySelector("#track-list");
const quality=document.querySelector("#quality");
const zipButton=document.querySelector("#download-zip");
const zipStatus=document.querySelector("#zip-status");

let tracks=[];
let sourceFiles=[];
let completedJobs=[];
let activeConversions=0;

function cleanTitle(value){return value.trim().replace(/\s+/g," ")}
function key(value){return cleanTitle(value).replace(/\.(mp3|wav|m4a|aac|flac|ogg|opus|aiff|aif)$/i,"").toLocaleLowerCase("id").replace(/[^a-z0-9]+/g,"")}
function formatSize(bytes){if(!Number.isFinite(bytes))return "";const units=["B","KB","MB","GB"];let size=bytes,index=0;while(size>=1024&&index<units.length-1){size/=1024;index++}return size.toFixed(index?1:0)+" "+units[index]}
function updateCount(){count.textContent=input.value.split(/\r?\n/).map(cleanTitle).filter(Boolean).length+" lagu"}
function findFile(title){const normalized=key(title);return sourceFiles.find(file=>key(file.name)===normalized)||sourceFiles.find(file=>normalized.length>=4&&key(file.name).includes(normalized))}
function safeFilename(value){return cleanTitle(value).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9 _-]/g,"").trim().replace(/\s+/g," ").slice(0,90)||"audio"}
function downloadBlob(blob,filename){const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download=filename;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
function setZipAvailability(){zipButton.disabled=completedJobs.length===0||activeConversions>0}
input.addEventListener("input",updateCount);

fileInput.addEventListener("change",()=>{
  sourceFiles=[...fileInput.files];
  const total=sourceFiles.reduce((sum,file)=>sum+file.size,0);
  fileSummary.textContent=sourceFiles.length?sourceFiles.length+" file dipilih · "+formatSize(total):"Belum ada file dipilih.";
  render();
});

document.querySelector("#build-list").addEventListener("click",()=>{
  const seen=new Set();
  tracks=input.value.split(/\r?\n/).map(cleanTitle).filter(Boolean).filter(title=>{
    const normalized=key(title);
    if(!normalized||seen.has(normalized))return false;
    seen.add(normalized);
    return true;
  }).map(title=>({title,status:"",busy:false,progress:0,blob:null,filename:""}));
  completedJobs=[];
  zipStatus.textContent="";
  render();
});

function render(){
  setZipAvailability();
  if(!tracks.length){list.innerHTML='<div class="empty-state">Daftar lagu akan muncul di sini.</div>';return}
  list.replaceChildren();
  tracks.forEach((track,index)=>{
    const file=findFile(track.title);
    const row=document.createElement("div");
    row.className="track";
    const number=document.createElement("span");
    number.className="track-number";
    number.textContent=String(index+1).padStart(2,"0");
    const info=document.createElement("div");
    info.className="track-info";
    const title=document.createElement("div");
    title.className="track-title";
    title.textContent=track.title;
    const meta=document.createElement("div");
    meta.className="track-meta";
    meta.textContent=file?file.name+" · "+formatSize(file.size):"File audio belum cocok";
    info.append(title,meta);
    const status=document.createElement("span");
    status.className="track-status";
    status.textContent=track.status;
    const progress=document.createElement("progress");
    progress.className="track-progress";
    progress.max=100;
    progress.value=track.progress||0;
    progress.hidden=!track.busy;
    const search=document.createElement("button");
    search.className="search-button";
    search.type="button";
    search.textContent="Cari sumber";
    search.addEventListener("click",()=>window.open("https://www.youtube.com/results?search_query="+encodeURIComponent(track.title),"_blank","noopener,noreferrer"));
    const button=document.createElement("button");
    button.className="download-button";
    button.type="button";
    button.textContent=track.busy?"Memproses…":track.blob?"Unduh MP3":"Download MP3";
    button.disabled=!file||track.busy;
    button.addEventListener("click",()=>{
      if(track.blob)downloadBlob(track.blob,track.filename);
      else convertTrack(index,file);
    });
    row.append(number,info,status,search,button);
    if(track.busy)row.append(progress);
    list.append(row);
  });
}

function floatTo16BitPCM(samples,start,end){
  const output=new Int16Array(end-start);
  for(let i=start;i<end;i++){
    const sample=Math.max(-1,Math.min(1,samples[i]));
    output[i-start]=sample<0?sample*32768:sample*32767;
  }
  return output;
}

async function convertTrack(index,file){
  const track=tracks[index];
  if(!window.lamejs||!window.lamejs.Mp3Encoder){track.status="Encoder MP3 gagal dimuat. Muat ulang halaman.";render();return}
  if(file.size>40*1024*1024){track.status="File terlalu besar untuk konversi browser (maks. 40 MB).";render();return}
  track.busy=true;
  track.progress=0;
  track.status="Membaca file audio…";
  activeConversions++;
  render();
  let audioContext=null;
  try{
    const AudioContextClass=window.AudioContext||window.webkitAudioContext;
    const OfflineContextClass=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!AudioContextClass||!OfflineContextClass)throw Error("Browser ini belum mendukung konversi audio.");
    audioContext=new AudioContextClass();
    const inputBuffer=await audioContext.decodeAudioData(await file.arrayBuffer());
    if(!inputBuffer.duration||inputBuffer.duration>900)throw Error("Durasi audio tidak valid atau melebihi 15 menit.");
    track.status="Menyiapkan audio stereo 44,1 kHz…";
    render();
    const frameCount=Math.ceil(inputBuffer.duration*44100);
    const offline=new OfflineContextClass(2,frameCount,44100);
    const source=offline.createBufferSource();
    source.buffer=inputBuffer;
    source.connect(offline.destination);
    source.start(0);
    const rendered=await offline.startRendering();
    const left=rendered.getChannelData(0);
    const right=rendered.getChannelData(1);
    const bitrate=Number(quality.value);
    const encoder=new window.lamejs.Mp3Encoder(2,44100,bitrate);
    const chunks=[];
    const blockSize=1152;
    const totalBlocks=Math.ceil(left.length/blockSize);
    track.status="Mengonversi ke MP3 "+bitrate+" kbps…";
    for(let block=0;block<totalBlocks;block++){
      const start=block*blockSize;
      const end=Math.min(start+blockSize,left.length);
      const encoded=encoder.encodeBuffer(floatTo16BitPCM(left,start,end),floatTo16BitPCM(right,start,end));
      if(encoded.length)chunks.push(new Uint8Array(encoded));
      if(block%24===0||block===totalBlocks-1){
        track.progress=Math.round((block+1)/totalBlocks*100);
        render();
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
    }
    const finalChunk=encoder.flush();
    if(finalChunk.length)chunks.push(new Uint8Array(finalChunk));
    const blob=new Blob(chunks,{type:"audio/mpeg"});
    if(!blob.size)throw Error("Konversi menghasilkan file kosong.");
    track.blob=blob;
    track.filename=safeFilename(track.title)+".mp3";
    track.progress=100;
    track.status="Selesai · "+formatSize(blob.size)+" · "+bitrate+" kbps";
    completedJobs=completedJobs.filter(job=>job.title!==track.title);
    completedJobs.push({title:track.title,filename:track.filename,blob});
    downloadBlob(blob,track.filename);
  }catch(error){
    track.status=error&&error.message?error.message:"Konversi gagal. Coba file audio lain.";
    track.blob=null;
  }finally{
    if(audioContext)await audioContext.close().catch(()=>{});
    track.busy=false;
    activeConversions=Math.max(0,activeConversions-1);
    render();
  }
}

zipButton.addEventListener("click",async()=>{
  if(!completedJobs.length||!window.JSZip||activeConversions)return;
  zipButton.disabled=true;
  zipStatus.textContent="Menyiapkan ZIP…";
  try{
    const zip=new window.JSZip();
    completedJobs.forEach(job=>zip.file(job.filename,job.blob));
    const archive=await zip.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:3}},metadata=>{
      zipStatus.textContent="Membuat ZIP… "+Math.round(metadata.percent)+"%";
    });
    downloadBlob(archive,"music-downloader.zip");
    zipStatus.textContent="ZIP siap · "+formatSize(archive.size);
  }catch(error){
    zipStatus.textContent=error.message||"Gagal membuat ZIP.";
  }finally{
    setZipAvailability();
  }
});

updateCount();
render();
