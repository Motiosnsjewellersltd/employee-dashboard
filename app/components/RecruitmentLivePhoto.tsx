"use client";
import {useEffect,useRef,useState} from 'react';
import styles from './Recruitment.module.css';

const PHOTO_LIMIT=512*1024;
function errorName(error:unknown){
 return typeof error==='object'&&error!==null&&'name' in error?String(error.name):'';
}
function cameraError(error:unknown){
 const name=errorName(error);
 if(name==='NotAllowedError'||name==='PermissionDeniedError'||name==='SecurityError')return 'Camera access was blocked. Open this QR link directly in Chrome or Safari. Close any floating bubbles, screen overlays or smart sidebar. Allow Camera in your browser and phone settings, then tap Retry Camera.';
 if(name==='NotReadableError'||name==='TrackStartError'||name==='AbortError')return 'The camera is unavailable or being used by another app. Close other camera apps, then tap Retry Camera.';
 if(name==='NotFoundError'||name==='OverconstrainedError'||name==='DevicesNotFoundError')return 'No compatible camera was found. Check your device camera, then tap Retry Camera.';
 return 'Live camera could not open. Open this QR link directly in Chrome or Safari over HTTPS, allow camera access, then tap Retry Camera.';
}

function jpeg(canvas:HTMLCanvasElement,quality:number):Promise<Blob>{
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Photo could not be processed. Please retake it.')),'image/jpeg',quality));
}

// Generate the existing JPEG attachment directly from the live video frame.
// Keep the photo small enough to leave room for the required resume.
async function photoFile(source:CanvasImageSource,width:number,height:number):Promise<File>{
 if(!width||!height)throw Error('Photo is not ready. Please try again.');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)throw Error('Photo processing is not available. Please try another browser.');
 let scale=Math.min(1,1280/Math.max(width,height));
 for(const quality of [0.92,0.8,0.65,0.5,0.45]){
  canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0,canvas.width,canvas.height);
  const blob=await jpeg(canvas,quality);
  if(blob.type!=='image/jpeg')throw Error('JPEG processing is not supported. Please try Chrome or Safari.');
  if(blob.size<=PHOTO_LIMIT&&blob.size>0)return new File([blob],'live-photo.jpg',{type:'image/jpeg'});
  scale*=0.8;
 }
 throw Error('Photo is too large. Please retake a smaller photo.');
}

export default function RecruitmentLivePhoto({photo,onCapture,existingPhoto=false}:{photo:File|null;onCapture:(file:File)=>void;existingPhoto?:boolean}){
 const video=useRef<HTMLVideoElement>(null),stream=useRef<MediaStream|null>(null),alive=useRef(true),operation=useRef(0),busyRef=useRef(false);
 const[active,setActive]=useState(false),[starting,setStarting]=useState(false),[processing,setProcessing]=useState(false),[error,setError]=useState(''),[preview,setPreview]=useState('');
 function stop(){stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(video.current)video.current.srcObject=null;}
 function current(id:number){return alive.current&&operation.current===id;}
 function close(){operation.current++;stop();busyRef.current=false;setActive(false);setStarting(false);setProcessing(false);setError('');}
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;operation.current++;busyRef.current=false;stop();};},[]);
 useEffect(()=>{if(!photo){setPreview('');return;}const url=URL.createObjectURL(photo);setPreview(url);return()=>URL.revokeObjectURL(url);},[photo]);
 function playPreview(){const id=operation.current,v=video.current;if(!v)return;void v.play().then(()=>{if(current(id))setError('');}).catch(()=>{if(current(id))setError('Tap the live camera preview to start it, then take your photo.');});}
 useEffect(()=>{if(active&&video.current&&stream.current){video.current.srcObject=stream.current;playPreview();}},[active]);
 async function open(){
  if(busyRef.current||stream.current)return;
  const id=++operation.current;busyRef.current=true;setStarting(true);setError('');
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera API unavailable');
   let camera:MediaStream;
   try{camera=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:960},height:{ideal:1280}},audio:false});}
   catch(e){
    // Retry with basic video constraints only for device/constraint incompatibility.
    // Never retry a denied permission automatically or offer a file picker.
    if(!current(id)||!['NotFoundError','OverconstrainedError','DevicesNotFoundError','ConstraintNotSatisfiedError'].includes(errorName(e)))throw e;
    camera=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
   }
   if(!current(id)){camera.getTracks().forEach(t=>t.stop());return;}
   stop();stream.current=camera;setActive(true);
  }catch(e){if(current(id))setError(cameraError(e));}
  finally{if(current(id)){busyRef.current=false;setStarting(false);}}
 }
 async function capture(){
  if(busyRef.current)return;
  const v=video.current,camera=stream.current;
  if(!camera||!camera.getVideoTracks().some(t=>t.readyState==='live')){close();setError('The live camera has stopped. Tap Retry Camera and take a new photo.');return;}
  if(!v?.videoWidth||!v.videoHeight||v.readyState<2||v.paused){setError('Wait until the live camera preview is running. Tap the preview if needed, then take your photo.');return;}
  const id=++operation.current;busyRef.current=true;setProcessing(true);setError('');
  try{const file=await photoFile(v,v.videoWidth,v.videoHeight);if(current(id)){onCapture(file);stop();setActive(false);}}
  catch(e){if(current(id))setError(e instanceof Error?e.message:'Photo could not be captured. Please try again.');}
  finally{if(current(id)){busyRef.current=false;setProcessing(false);}}
 }
 return <div className={styles.livePhoto}>
  <b>Live Photo</b>
  {active?<video ref={video} autoPlay playsInline muted aria-label="Live camera preview" onClick={playPreview}/>:preview?<img src={preview} alt="Captured live photograph"/>:null}
  <div className={styles.actions}>
   {active?<><button type="button" className="primary" disabled={processing} onClick={()=>void capture()}>{processing?'Processing Photo…':'Take Photo'}</button><button type="button" className="light" onClick={close}>Close Camera</button></>:<><button type="button" className="light" disabled={starting||processing} onClick={()=>void open()}>{starting?'Opening Camera…':error?'Retry Camera':photo||existingPhoto?'Retake Live Photo':'Open Camera'}</button>{starting&&<button type="button" className="light" onClick={close}>Cancel</button>}</>}
  </div>
  <small style={{flexBasis:'100%'}}>Take a new photo using the live camera. Gallery and photo file selection are not available.</small>
  {starting&&<small role="status">Allow camera access when prompted by your browser.</small>}
  {processing&&<small role="status">Preparing photo…</small>}
  {error&&<p role="alert" className={styles.error}>{error}</p>}
 </div>;
}
