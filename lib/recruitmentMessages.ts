import {recruitmentDisplayNumber} from '@/lib/recruitmentNumber';
import {normalizeRecruitmentTrackingLinks} from '@/lib/recruitmentPublicUrl';
import { prisma } from "@/lib/prisma";
import {recruitmentTrackingUrl} from '@/lib/recruitmentTracking';
import { recruitmentMessage } from "@/lib/recruitmentPolicy";
export function recruitmentConnections(){return{email:Boolean(process.env.RECRUITMENT_RESEND_API_KEY&&process.env.RECRUITMENT_EMAIL_FROM),whatsapp:Boolean(process.env.WATI_API_BASE_URL&&process.env.WATI_API_TOKEN&&process.env.RECRUITMENT_WATI_TEMPLATES)};}
export async function queueRecruitmentEvent(tx:any,candidate:any,kind:string,key:string,actorName:string,channels:{email?:boolean;whatsapp?:boolean},interview?:any){
 const message=recruitmentMessage({...candidate,applicationNumber:recruitmentDisplayNumber(candidate)},kind,interview);message.body=message.body.replace('\n\nHR Team',`\nTrack your application status: ${recruitmentTrackingUrl(candidate.id)}\n\nHR Team`);
 const expiresAt=interview?new Date(interview.scheduledAt):new Date(Date.now()+7*86400000);
 const event=await tx.recruitmentEvent.upsert({where:{dedupeKey:key},update:{},create:{candidateId:candidate.id,dedupeKey:key,kind,status:candidate.status,...message,toEmail:candidate.email,toMobile:candidate.mobile,expiresAt,actorName,deliveries:{create:[...(channels.email&&candidate.emailConsent&&candidate.email?[{channel:"EMAIL"}]:[]),...(channels.whatsapp&&candidate.whatsappConsent?[{channel:"WHATSAPP"}]:[])]}}});return event;
}
function watiTemplate(kind:string){try{const templates=JSON.parse(process.env.RECRUITMENT_WATI_TEMPLATES||"{}");const name=templates[kind]||(kind==="TRACKING_LINK"?templates.RECEIVED:null);return typeof name==="string"&&/^[a-z0-9_]{1,100}$/.test(name)?name:null;}catch{return null;}}
async function transport(row:any){
 const body=normalizeRecruitmentTrackingLinks(row.event.body);
 if(row.channel==="EMAIL"){
  if(!process.env.RECRUITMENT_RESEND_API_KEY||!process.env.RECRUITMENT_EMAIL_FROM)return{status:"SETUP_REQUIRED",detail:"Configure the recruitment email sender."};
  const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${process.env.RECRUITMENT_RESEND_API_KEY}`,"Content-Type":"application/json","Idempotency-Key":`recruitment-${row.id}`},body:JSON.stringify({from:process.env.RECRUITMENT_EMAIL_FROM,to:[row.event.toEmail],subject:row.event.subject,text:body}),signal:AbortSignal.timeout(8000)});
  const data=await response.json().catch(()=>null);if(response.ok&&typeof data?.id==="string")return{status:"ACCEPTED",providerId:data.id.slice(0,200),detail:"Accepted by email provider; delivery is not confirmed."};return{status:response.status<500?"FAILED":"UNKNOWN",detail:`Email provider returned HTTP ${response.status}.`};
 }
 const template=watiTemplate(row.event.kind),base=process.env.WATI_API_BASE_URL?.replace(/\/$/,""),token=process.env.WATI_API_TOKEN?.replace(/^Bearer\s+/i,"").trim();
 if(!template||!base||!token)return{status:"SETUP_REQUIRED",detail:"Configure the approved recruitment WhatsApp template."};
 let target;try{target=new URL(base);if(target.protocol!=="https:"||target.username||target.password)throw Error();}catch{return{status:"SETUP_REQUIRED",detail:"WATI must use a valid HTTPS API base URL."};}
 // Approved templates use candidate_name and recruitment_update; private feedback is never included.
 const response=await fetch(`${target.toString().replace(/\/$/,"")}/api/v1/sendTemplateMessage?whatsappNumber=${encodeURIComponent(row.event.toMobile)}`,{method:"POST",headers:{Authorization:`Bearer ${token}`,Accept:"application/json","Content-Type":"application/json"},body:JSON.stringify({template_name:template,broadcast_name:`recruitment_${row.id}`,parameters:[{name:"candidate_name",value:body.split("\n\n")[0].replace(/^Hello /,"").replace(/,$/,"")},{name:"recruitment_update",value:body.split("\n\n")[1].replace(/\s+/g," ")}]}),signal:AbortSignal.timeout(8000)});
 const data=await response.json().catch(()=>null);if(response.ok&&data?.result===true)return{status:"ACCEPTED",providerId:String(data.messageId||data.message?.id||data.id||"").slice(0,200)||null,detail:"Accepted by WhatsApp provider; delivery is not confirmed."};return{status:response.status>=500||response.ok&&!data?"UNKNOWN":"FAILED",detail:response.ok?"WhatsApp provider did not confirm acceptance.":`WhatsApp provider returned HTTP ${response.status}.`};
}
export async function dispatchRecruitmentMessages(eventId?:string){
 const now=new Date();await prisma.recruitmentDelivery.updateMany({where:{status:"PROCESSING",attemptedAt:{lt:new Date(Date.now()-10*60000)}},data:{status:"UNKNOWN",detail:"The send result is not confirmed. Check the provider before attempting another send."}});
 const connections=recruitmentConnections(),ready=[...(connections.email?["EMAIL"]:[]),...(connections.whatsapp?["WHATSAPP"]:[])];
 const rows=await prisma.recruitmentDelivery.findMany({where:{...(eventId?{eventId}:{}),OR:[{status:"QUEUED"},{status:"SETUP_REQUIRED",channel:{in:ready}}]},include:{event:{include:{candidate:true}}},orderBy:{createdAt:"asc"},take:12});
 for(let i=0;i<rows.length;i+=4)await Promise.all(rows.slice(i,i+4).map(async row=>{
  // A delete and a send claim must share the candidate lock. Once PROCESSING,
  // Admin deletion waits until the send result is recorded.
  const claimed=await prisma.$transaction(async tx=>{
   await tx.$queryRaw`SELECT "id" FROM "RecruitmentCandidate" WHERE "id" = ${row.event.candidateId} FOR UPDATE`;
   const claim=await tx.recruitmentDelivery.updateMany({where:{id:row.id,status:row.status},data:{status:"PROCESSING",attemptedAt:new Date()}});if(!claim.count)return false;
   const fresh=await tx.recruitmentCandidate.findUnique({where:{id:row.event.candidateId}});
   const allowed=fresh&&!fresh.deletedAt&&fresh.status===row.event.status&&row.event.expiresAt>new Date()&&(row.channel==="EMAIL"?fresh.emailConsent&&fresh.email===row.event.toEmail:fresh.whatsappConsent&&fresh.mobile===row.event.toMobile);
   if(!allowed){await tx.recruitmentDelivery.update({where:{id:row.id},data:{status:"CANCELLED",detail:"The update expired, was superseded, or the recipient/consent changed."}});return false;}
   return true;
  });if(!claimed)return;
  let result:{status:string;providerId?:string|null;detail:string};try{result=await transport(row);}catch{result={status:"UNKNOWN",detail:"The provider response is not confirmed. Check provider history before resending."};}
  await prisma.recruitmentDelivery.update({where:{id:row.id},data:{...result,...(result.status==="ACCEPTED"?{acceptedAt:new Date()}:{} )}});
 }));
 return{processed:rows.length,remaining:await prisma.recruitmentDelivery.count({where:{OR:[{status:"QUEUED"},{status:"SETUP_REQUIRED",channel:{in:ready}}]}})};
}
export async function queueRecruitmentReminders(){
 const now=new Date(),soon=new Date(Date.now()+24*3600000);
 const interviews=await prisma.recruitmentInterview.findMany({where:{cancelledAt:null,scheduledAt:{gt:now,lte:soon},candidate:{deletedAt:null,status:{in:["SCHEDULED","NEXT_ROUND"]}}},include:{candidate:true},orderBy:{scheduledAt:"asc"},take:250});let count=0;
 for(const interview of interviews){const hours=(interview.scheduledAt.getTime()-now.getTime())/3600000,kind=hours<=2?"REMINDER_2H":"REMINDER_24H";await prisma.$transaction(async tx=>{
  // Serialize schedule/status edits and reminders for this candidate.
  await tx.$queryRaw`SELECT "id" FROM "RecruitmentCandidate" WHERE "id" = ${interview.candidateId} FOR UPDATE`;
  const current=await tx.recruitmentInterview.findUnique({where:{id:interview.id},include:{candidate:true}});if(!current||current.cancelledAt||current.scheduledAt<=new Date()||current.candidate.deletedAt||!["SCHEDULED","NEXT_ROUND"].includes(current.candidate.status))return;
  await queueRecruitmentEvent(tx,current.candidate,kind,`reminder:${current.id}:${kind}`,"Recruitment Scheduler",{email:true,whatsapp:true},current);count++;
 });}return count;
}
