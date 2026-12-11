import {validateJoiningDocuments} from '@/lib/recruitmentJoining';
import { createHash } from "node:crypto";
import {allocateRecruitmentNumber,lockRecruitmentNumber} from '@/lib/recruitmentNumber';
import { prisma } from "@/lib/prisma";
import { RecruitmentError,recruitmentNextRoundError,recruitmentApplication,recruitmentInterview,recruitmentText,RECRUITMENT_STATUSES } from "@/lib/recruitmentPolicy";
import { queueRecruitmentEvent,dispatchRecruitmentMessages } from "@/lib/recruitmentMessages";
import { requireHrPermission } from "@/lib/permissions";
export const recruitmentInclude={interviews:{orderBy:{createdAt:"desc" as const}},events:{orderBy:{createdAt:"desc" as const},include:{deliveries:true}},files:{select:{id:true,kind:true,fileName:true,fileType:true,fileSize:true}},};
export async function createRecruitmentCandidate(body:any,actor:{id:string;name:string}){
 const input=recruitmentApplication(body),requestId=recruitmentText(body.requestId,80,true);if(!/^[a-zA-Z0-9-]{16,80}$/.test(requestId))throw new RecruitmentError("Invalid save request. Reopen the form.");
 let eventId="";const candidate=await prisma.$transaction(async tx=>{
  await lockRecruitmentNumber(tx);
  // Request ID is an idempotency key scoped to the actor, preventing duplicate saves.
  const number=`CAN-${new Date().getFullYear()}-${createHash("sha256").update(actor.id+":"+requestId).digest("hex").slice(0,16).toUpperCase()}`;const existing=await tx.recruitmentCandidate.findUnique({where:{applicationNumber:number}});if(existing)return existing;
  const candidate=await tx.recruitmentCandidate.upsert({where:{applicationNumber:number},update:{},create:{...input,applicationNumber:number,publicApplicationNumber:await allocateRecruitmentNumber(tx),createdById:actor.id,createdByName:actor.name}});
  const event=await queueRecruitmentEvent(tx,candidate,"RECEIVED",`created:${candidate.id}`,actor.name,{email:body.sendConfirmation!==false,whatsapp:body.sendConfirmation!==false});eventId=event.id;return candidate;
 });
 if(eventId)await dispatchRecruitmentMessages(eventId).catch(()=>null);return candidate;
}
export async function updateRecruitmentCandidate(id:string,body:any,actor:{id:string;name:string;role:string}){
 let eventId="";const result=await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "RecruitmentCandidate" WHERE "id" = ${id} FOR UPDATE`;
  const current=await tx.recruitmentCandidate.findUnique({where:{id},include:{interviews:{orderBy:{createdAt:"desc"}}}});
  if(!current||current.deletedAt)throw new RecruitmentError("Candidate not found.",404);
  if(!Number.isInteger(body.version)||body.version!==current.version)throw new RecruitmentError("This candidate was updated elsewhere. Refresh before saving.",409);
  if(body.action==="SEND_TRACKING_LINK"){
   if(!["ADMIN","HR"].includes(actor.role))throw new RecruitmentError("Only Admin and HR can send tracking links.",403);
   const channels={email:body.channels?.email===true,whatsapp:body.channels?.whatsapp===true};
   if(!channels.email&&!channels.whatsapp)throw new RecruitmentError("Choose an email or WhatsApp channel.");
   if(channels.email&&(!current.emailConsent||!current.email)||channels.whatsapp&&!current.whatsappConsent)throw new RecruitmentError("Candidate consent is required for the selected channels.");
   const event=await queueRecruitmentEvent(tx,current,"TRACKING_LINK",`tracking:${id}:${current.version}:${channels.email?"e":""}${channels.whatsapp?"w":""}`,actor.name,channels);eventId=event.id;return current;
  }
  if(body.action==='JOINING_DOCUMENTS'){
   if(!['ADMIN','HR'].includes(actor.role))throw new RecruitmentError('Only Admin and HR can update joining documents.',403);
   const joiningDocuments=validateJoiningDocuments(body.documents);
   return tx.recruitmentCandidate.update({where:{id},data:{profile:{...(current.profile as Record<string,any>),joiningDocuments,joiningDocumentsUpdatedBy:actor.name,joiningDocumentsUpdatedAt:new Date().toISOString()},version:{increment:1}}});
  }
  if(body.action==="EDIT"){const values=recruitmentApplication(body);return tx.recruitmentCandidate.update({where:{id},data:{...values,profile:{...(current.profile as Record<string,any>),...values.profile},version:{increment:1}}});}
  if(body.action==="ASSIGN_BRANCH"){const branch=recruitmentText(body.branch,80,true);return tx.recruitmentCandidate.update({where:{id},data:{branch,version:{increment:1}}});}
  if(body.action==="ARCHIVE"){
   await tx.recruitmentInterview.updateMany({where:{candidateId:id,cancelledAt:null},data:{cancelledAt:new Date()}});
   await tx.recruitmentDelivery.updateMany({where:{event:{candidateId:id},status:{in:["QUEUED","SETUP_REQUIRED","FAILED"]}},data:{status:"CANCELLED",detail:"Candidate archived."}});
   return tx.recruitmentCandidate.update({where:{id},data:{deletedAt:new Date(),version:{increment:1}}});
  }
  if(body.action==="LINK_EMPLOYEE"){
   try{await requireHrPermission(actor.role,"hrCanAddEmployee");}catch{throw new RecruitmentError("HR is not allowed to add employees.",403);}if(current.status!=="JOINED")throw new RecruitmentError("Record joining before creating an employee.");
   const employee=await tx.employee.findFirst({where:{id:recruitmentText(body.employeeId,100,true),deletedAt:null}});
   if(!employee||employee.role!=="EMPLOYEE"||employee.mobile.replace(/\D/g,"").slice(-10)!==current.mobile.slice(-10))throw new RecruitmentError("The employee does not match this candidate.");
   if(current.employeeId&&current.employeeId!==employee.id)throw new RecruitmentError("Candidate is already linked to another employee.",409);
   return tx.recruitmentCandidate.update({where:{id},data:{employeeId:employee.id,version:{increment:1}}});
  }
  if(body.action==="FEEDBACK"){
   if(!["ADMIN","HR"].includes(actor.role))throw new RecruitmentError("Only Admin and HR can save feedback.",403);
   const interview=await tx.recruitmentInterview.findFirst({where:{id:recruitmentText(body.interviewId,100,true),candidateId:id}});if(!interview)throw new RecruitmentError("Interview not found.",404);
   await tx.recruitmentInterview.update({where:{id:interview.id},data:{remarks:recruitmentText(body.remarks,5000,true),recommendation:recruitmentText(body.recommendation,80)}});
   return tx.recruitmentCandidate.update({where:{id},data:{version:{increment:1}}});
  }
  if(body.action!=="STATUS")throw new RecruitmentError("Invalid action.");
  const status=recruitmentText(body.status,40,true);if(!(RECRUITMENT_STATUSES as readonly string[]).includes(status))throw new RecruitmentError("Choose a valid status.");
  const feedbackError=recruitmentNextRoundError(current,status);if(feedbackError)throw new RecruitmentError(feedbackError);
  const schedule=body.interview?recruitmentInterview(body.interview):null;
  const joining=status==="JOINING_CONFIRMED"?recruitmentInterview({...body.joining,interviewer:"HR Team",mode:"In Person"}):null;
  if(["SCHEDULED","NEXT_ROUND"].includes(status)&&!schedule)throw new RecruitmentError("Enter the next interview schedule.");
  if(status===current.status&&!schedule&&!joining)throw new RecruitmentError("This status is already saved.",409);
  if(body.channels?.email&&(!current.emailConsent||!current.email)||body.channels?.whatsapp&&!current.whatsappConsent)throw new RecruitmentError("Candidate consent and contact details are required for the selected channels.");
  if(status===current.status&&schedule&&current.interviews.some(i=>!i.cancelledAt&&i.scheduledAt.getTime()===schedule.scheduledAt.getTime()&&i.interviewer===schedule.interviewer&&i.location===schedule.location))throw new RecruitmentError("This interview is already scheduled.",409);
  await tx.recruitmentDelivery.updateMany({where:{event:{candidateId:id},status:{in:["QUEUED","SETUP_REQUIRED","FAILED"]}},data:{status:"CANCELLED",detail:"Superseded by a newer recruitment update."}});
  await tx.recruitmentInterview.updateMany({where:{candidateId:id,cancelledAt:null,scheduledAt:{gt:new Date() }},data:{cancelledAt:new Date()}});
  if(status==="INTERVIEWED"&&!current.interviews.length)await tx.recruitmentInterview.create({data:{candidateId:id,scheduledAt:new Date(),interviewer:actor.name,location:current.branch||"HR Office",mode:"In Person"}});
  let interview;if(schedule)interview=await tx.recruitmentInterview.create({data:{candidateId:id,...schedule}});
  const updated=await tx.recruitmentCandidate.update({where:{id},data:{status,...(joining?{profile:{...(current.profile as Record<string,any>),joining:{scheduledAt:joining.scheduledAt.toISOString(),location:joining.location,mode:joining.mode}}}:{}),version:{increment:1}}});
  const kind=current.status===status&&["SCHEDULED","NEXT_ROUND"].includes(status)?"RESCHEDULED":status;
  const event=await queueRecruitmentEvent(tx,updated,kind,`status:${id}:${updated.version}`,actor.name,{email:body.channels?.email===true,whatsapp:body.channels?.whatsapp===true},joining||interview);eventId=event.id;
  return updated;
 });if(eventId)await dispatchRecruitmentMessages(eventId).catch(()=>null);return result;
}

export async function deleteRecruitmentCandidate(id:string,version:number,actor:{role:string}){
 if(actor.role!=='ADMIN')throw new RecruitmentError('Only Admin can permanently delete candidates.',403);
 return prisma.$transaction(async tx=>{await tx.$queryRaw`SELECT "id" FROM "RecruitmentCandidate" WHERE "id" = ${id} FOR UPDATE`;
 const c=await tx.recruitmentCandidate.findUnique({where:{id}});if(!c)throw new RecruitmentError('Candidate not found.',404);
 if(!Number.isInteger(version)||version!==c.version)throw new RecruitmentError('Candidate changed. Refresh before deleting.',409);
 if(await tx.recruitmentDelivery.count({where:{event:{candidateId:id},status:'PROCESSING'}}))throw new RecruitmentError('A message is being processed. Retry after it finishes.',409);
 // Recruitment foreign keys cascade to interviews, events, deliveries and private files.
 await tx.recruitmentCandidate.delete({where:{id}});return {deleted:true};});
}
