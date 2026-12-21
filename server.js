import express from "express";
import helmet from "helmet";
import multer from "multer";
import archiver from "archiver";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
const app=express(),PORT=Number(process.env.PORT||3000),ROOT=path.join(os.tmpdir(),"music-downloader"),JOBS=new Map(),MAX_UPLOAD=200*1024*1024,JOB_TTL=6*60*60*1000;
await fs.mkdir(ROOT,{recursive:true});
app.use(helmet({crossOriginResourcePolicy:{policy:"cross-origin"}}));
app.use((req,res,next)=>{res.setHeader("Access-Control-Allow-Origin",process.env.FRONTEND_ORIGIN||"*");res.setHeader("Access-Control-Allow-Methods","GET,POST,OPTIONS");res.setHeader("Access-Control-Allow-Headers","Content-Type");if(req.method==="OPTIONS")return res.sendStatus(204);next()});
app.use(express.json({limit:"32kb"}));
const upload=multer({dest:ROOT,limits:{fileSize:MAX_UPLOAD,files:1},fileFilter:(_req,file,cb)=>{const ok=/\.(mp3|wav|m4a|aac|flac|ogg|opus|mp4|mov|webm)$/i.test(file.originalname);cb(ok?null:new Error("Format file tidak didukung."),ok)}});
function run(command,args){return new Promise((resolve,reject)=>{const child=spawn(command,args,{stdio:["ignore","ignore","pipe"]});let err="";child.stderr.on("data",c=>{err+=c.toString()});child.on("error",reject);child.on("close",code=>code===0?resolve():reject(Error(err.slice(-1200)||"Proses audio gagal.")))})}
function safeName(v){return String(v||"audio").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9 _-]/g,"").trim().replace(/\s+/g," ").slice(0,90)||"audio"}
function cleanupExpired(){const cutoff=Date.now()-JOB_TTL;for(const[id,job]of JOBS){if(job.created<cutoff){JOBS.delete(id);fs.rm(job.output,{force:true}).catch(()=>{})}}}
app.get("/api/health",(_req,res)=>res.json({ok:true,service:"music-downloader"}));
app.post("/api/convert",upload.single("audio"),async(req,res)=>{if(!req.file)return res.status(400).json({error:"Pilih file audio atau video milikmu terlebih dahulu."});const bitrate=req.body.quality==="320"?"320k":"192k",title=safeName(req.body.title||path.parse(req.file.originalname).name),id=randomUUID(),output=path.join(ROOT,id+".mp3");try{await run("ffmpeg",["-nostdin","-hide_banner","-loglevel","error","-y","-i",req.file.path,"-vn","-map_metadata","-1","-codec:a","libmp3lame","-b:a",bitrate,"-ar","44100","-ac","2",output]);const stat=await fs.stat(output);if(!stat.size)throw Error("File hasil konversi kosong.");cleanupExpired();JOBS.set(id,{output,filename:title+".mp3",size:stat.size,created:Date.now()});res.json({id,filename:title+".mp3",size:stat.size,downloadUrl:"/api/download/"+id})}catch(e){console.error("Audio conversion failed:",e.message);await fs.rm(output,{force:true}).catch(()=>{});res.status(422).json({error:"Konversi gagal. Pastikan file valid dan berisi audio."})}finally{await fs.rm(req.file.path,{force:true}).catch(()=>{})}});
app.get("/api/download/:id",async(req,res)=>{const job=JOBS.get(req.params.id);if(!job)return res.status(404).json({error:"File tidak ditemukan atau sesi sudah berakhir."});res.download(job.output,job.filename)});
app.post("/api/zip",async(req,res)=>{const ids=Array.isArray(req.body.ids)?[...new Set(req.body.ids)].slice(0,100):[],jobs=ids.map(id=>JOBS.get(id)).filter(Boolean);if(!jobs.length)return res.status(400).json({error:"Belum ada file hasil konversi untuk dimasukkan ke ZIP."});res.setHeader("Content-Type","application/zip");res.setHeader("Content-Disposition",'attachment; filename="music-downloader.zip"');const archive=archiver("zip",{zlib:{level:6}});archive.on("error",e=>{console.error("ZIP error:",e.message);if(!res.headersSent)res.status(500);res.end()});archive.pipe(res);for(const job of jobs)archive.file(job.output,{name:job.filename});await archive.finalize()});
app.use((error,_req,res,_next)=>{const message=error instanceof multer.MulterError&&error.code==="LIMIT_FILE_SIZE"?"Ukuran file maksimal 200 MB.":(error.message||"Permintaan gagal.");res.status(400).json({error:message})});
app.listen(PORT,()=>console.log("Music Downloader listening on "+PORT));