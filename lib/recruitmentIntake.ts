import {allocateRecruitmentNumber,lockRecruitmentNumber,recruitmentDisplayNumber} from '@/lib/recruitmentNumber';
import { createHash,randomBytes,createHmac } from "node:crypto";
import { prisma } from "./prisma";
import { RecruitmentError,recruitmentApplication,recruitmentDay,recruitmentText } from "./recruitmentPolicy";
import { recruitmentDesignations } from "./recruitmentDesignations";
import { recruitmentFileData } from "./recruitmentFiles";
import {recruitmentTrackingPath} from './recruitmentTracking';
import { queueRecruitmentEvent,dispatchRecruitmentMessages } from "./recruitmentMessages";
export function recruitmentPublicOrigin(request:Request){if(request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('sec-fetch-site')==='cross-site')throw new RecruitmentError('Invalid application origin.',403);}
export async function recruitmentActiveLink(token:string){if(!/^[a-f0-9]{64}$/.test(token))throw new RecruitmentError('This application link is unavailable. Please contact HR.',404);const link=await prisma.recruitmentIntakeLink.findUnique({where:{token}});if(!link?.active)throw new RecruitmentError('This application link is unavailable. Please contact HR.',404);return link;}
export async function manageRecruitmentLink(action:string,name:string){return prisma.$transaction(async tx=>{await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(164902827)`;const old=await tx.recruitmentIntakeLink.findFirst({orderBy:{createdAt:'asc'}});if(action==='DISABLE'){if(!old)return null;return tx.recruitmentIntakeLink.update({where:{id:old.id},data:{active:false}});}if(action!=='CREATE')throw new RecruitmentError('Invalid link action.');if(old)return old.active?old:tx.recruitmentIntakeLink.update({where:{id:old.id},data:{active:true}});return tx.recruitmentIntakeLink.create({data:{id:'motisons-main',token:randomBytes(32).toString('hex'),createdByName:name}});});}
export async function submitRecruitmentIntake(token:string,body:any,files:{photo?:File;resume?:File},ip:string){
 const link=await recruitmentActiveLink(token),requestId=recruitmentText(body.requestId,80,true);if(!/^[a-zA-Z0-9-]{16,80}$/.test(requestId))throw new RecruitmentError('Invalid application. Please reopen the form.');
 if(body.website)throw new RecruitmentError('Application could not be submitted.');
 if(!files.photo?.size)throw new RecruitmentError("Take a live photo before submitting your application.");
 if(!files.resume?.size)throw new RecruitmentError("Attach your resume before submitting your application.");
 const positions=await recruitmentDesignations();if(!positions.includes(String(body.position||"")))throw new RecruitmentError("Choose a post from the available designations.");
 const input=recruitmentApplication({...body,department:"",branch:"",referenceEmployeeId:"",landline:"",applicationDate:recruitmentDay()}),size=(files.photo?.size||0)+(files.resume?.size||0);if(size>3*1024*1024)throw new RecruitmentError('Photo and resume together must be smaller than 3 MB.',413);
 const attachments:Awaited<ReturnType<typeof recruitmentFileData>>[]=[];if(files.photo?.size)attachments.push(await recruitmentFileData(files.photo,'PHOTO'));if(files.resume?.size)attachments.push(await recruitmentFileData(files.resume,'RESUME'));
 const number=`CAN-${new Date().getFullYear()}-${createHash('sha256').update('intake:'+link.id+':'+requestId).digest('hex').slice(0,16).toUpperCase()}`;let eventId='';
 const result=await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "RecruitmentIntakeLink" WHERE "id" = ${link.id} FOR UPDATE`;
  const current=await tx.recruitmentIntakeLink.findUnique({where:{id:link.id}});if(!current?.active)throw new RecruitmentError('This application link has closed. Please contact HR.',410);
  await lockRecruitmentNumber(tx);
  const old=await tx.recruitmentCandidate.findUnique({where:{applicationNumber:number}});if(old)return{applicationNumber:recruitmentDisplayNumber(old),trackingPath:recruitmentTrackingPath(old.id)};
  const hour=Math.floor(Date.now()/3600000),day=recruitmentDay(),ipKey=createHmac('sha256',link.token).update(ip||'unknown').digest('hex'),mobileKey=createHmac('sha256',link.token).update(input.mobile).digest('hex');
  for(const [key,max]of [[`ip:${ipKey}:${hour}`,12],[`mobile:${mobileKey}:${day}`,3],[`link:${link.id}:${day}`,300]]as const){const id=key;const row=await tx.recruitmentIntakeLimit.findUnique({where:{id}});if((row?.count||0)>=max)throw new RecruitmentError('Too many applications. Please contact HR or try again later.',429);await tx.recruitmentIntakeLimit.upsert({where:{id},create:{id,count:1,expiresAt:new Date(Date.now()+2*86400000)},update:{count:{increment:1}}});}
  await tx.recruitmentIntakeLimit.deleteMany({where:{expiresAt:{lt:new Date()}}});
  const candidate=await tx.recruitmentCandidate.create({data:{...input,profile:{...input.profile,intakeSource:'Candidate QR / Link'},applicationNumber:number,publicApplicationNumber:await allocateRecruitmentNumber(tx),createdById:'intake:'+link.id,createdByName:'Candidate Self-Application',files:{create:attachments}}});
  const event=await queueRecruitmentEvent(tx,candidate,'RECEIVED',`created:${candidate.id}`,'Candidate Self-Application',{email:input.emailConsent,whatsapp:input.whatsappConsent});eventId=event.id;
  return{applicationNumber:recruitmentDisplayNumber(candidate),trackingPath:recruitmentTrackingPath(candidate.id)};
 });if(eventId)await dispatchRecruitmentMessages(eventId).catch(()=>null);return result;
}
