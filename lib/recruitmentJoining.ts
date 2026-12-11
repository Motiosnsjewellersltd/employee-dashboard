// Shared joining-document rules. Public tracking returns pending labels only.
import {RecruitmentError,recruitmentText} from '@/lib/recruitmentPolicy';
export type JoiningDocument={id:string;label:string;received:boolean};
export function recruitmentJoiningStage(status:string){return ['JOINING_PENDING','JOINING_CONFIRMED','JOINED'].includes(status);}
export function recruitmentJoiningDocuments(profile:any):JoiningDocument[]{
 if(Array.isArray(profile?.joiningDocuments))return profile.joiningDocuments;
 const labels=['Identity Proof','Address Proof','Education Certificates','Bank Account Proof','Passport-size Photographs'];
 if(profile?.employmentType==='Experienced'||(!profile?.employmentType&&profile?.employment?.some((r:any)=>r.company||r.from)))labels.push('Experience Letter','Relieving Letter');
 return labels.map((label,index)=>({id:'document-'+(index+1),label,received:false}));
}
export function validateJoiningDocuments(value:unknown):JoiningDocument[]{
 if(!Array.isArray(value)||value.length>25)throw new RecruitmentError('Choose up to 25 joining documents.');
 const ids=new Set<string>(),labels=new Set<string>();
 return value.map(row=>{
  const id=recruitmentText(row?.id,80,true),label=recruitmentText(row?.label,120,true),key=label.toLowerCase();
  if(!/^[a-zA-Z0-9_-]+$/.test(id)||ids.has(id)||labels.has(key)||typeof row?.received!=='boolean')throw new RecruitmentError('Each document needs a unique name and a valid received status.');
  ids.add(id);labels.add(key);return{id,label,received:row.received};
 });
}
export function recruitmentPendingDocuments(status:string,profile:any){
 if(!recruitmentJoiningStage(status))return null;
 return recruitmentJoiningDocuments(profile).filter(row=>!row.received).map(row=>row.label);
}
