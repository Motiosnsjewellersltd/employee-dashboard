'use client';
import {useEffect,useRef,useState} from 'react';
import {recruitmentDraftKey,recruitmentReadDraft,recruitmentWriteDraft,type RecruitmentDraft} from '@/lib/recruitmentDraft';
export default function useRecruitmentDraft(scope:string,snapshot:Omit<RecruitmentDraft,'savedAt'>,restore:(value:RecruitmentDraft)=>void){
 const[ready,setReady]=useState(false),[message,setMessage]=useState(''),key=useRef(''),latest=useRef(snapshot),restoreFn=useRef(restore),queue=useRef<Promise<void>>(Promise.resolve()),finished=useRef(false),alive=useRef(true);latest.current=snapshot;restoreFn.current=restore;
 useEffect(()=>{let cancelled=false;alive.current=true;finished.current=false;setReady(false);try{key.current=recruitmentDraftKey(scope);}catch{setMessage('Draft storage is unavailable in this browser.');setReady(true);return;}
 recruitmentReadDraft(key.current).then(value=>{if(cancelled)return;if(value){if(value.candidateVersion!==latest.current.candidateVersion){setMessage('This candidate changed since the draft was saved. Current saved details have been loaded.');}else{restoreFn.current(value);setMessage('Draft restored on this device.');}}setReady(true);}).catch(()=>{if(!cancelled){setMessage('Draft could not be restored. Browser storage must be available for Save & Next.');setReady(true);}});return()=>{cancelled=true;alive.current=false;};},[scope]);
 async function persist(value:Omit<RecruitmentDraft,'savedAt'>=latest.current){if(finished.current)return;if(!ready||!key.current)throw Error('Draft storage is not ready. Please retry.');const draftKey=key.current,draft={...value,savedAt:Date.now()};const operation=queue.current.catch(()=>{}).then(()=>recruitmentWriteDraft(draftKey,draft));queue.current=operation;await operation;if(alive.current)setMessage('Draft saved on this device.');}
 useEffect(()=>{if(!ready||finished.current)return;void persist(snapshot).catch(e=>{if(alive.current)setMessage(e.message);});},[ready,snapshot.form,snapshot.photo,snapshot.resume,snapshot.step,snapshot.sameAddress,snapshot.send,snapshot.requestId,snapshot.educationIndex,snapshot.employmentIndex]);
 async function clear(){finished.current=true;await queue.current.catch(()=>{});if(key.current)await recruitmentWriteDraft(key.current,null);}
 return {ready,message,persist,clear};
}
