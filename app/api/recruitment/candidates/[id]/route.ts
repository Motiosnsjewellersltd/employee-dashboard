import {recruitmentDisplayNumber} from '@/lib/recruitmentNumber';
import { prisma } from "@/lib/prisma";
import { recruitmentBody,recruitmentFailure,recruitmentOk,recruitmentSession } from "@/lib/recruitmentAccess";
import { RecruitmentError } from "@/lib/recruitmentPolicy";
import { recruitmentInclude,updateRecruitmentCandidate,deleteRecruitmentCandidate } from "@/lib/recruitmentService";
import {recruitmentDuplicates} from '@/lib/recruitmentDuplicates';
import {recruitmentTrackingPath} from '@/lib/recruitmentTracking';
import { dispatchRecruitmentMessages } from "@/lib/recruitmentMessages";
export const runtime="nodejs";export const maxDuration=60;
type Context={params:Promise<{id:string}>};
export async function GET(_:Request,ctx:Context){try{await recruitmentSession();const {id}=await ctx.params;const candidate=await prisma.recruitmentCandidate.findUnique({where:{id},include:recruitmentInclude});if(!candidate||candidate.deletedAt)throw new RecruitmentError("Candidate not found.",404);const previous=await recruitmentDuplicates(candidate.mobile,candidate.email,id);return recruitmentOk({candidate:{...candidate,applicationNumber:recruitmentDisplayNumber(candidate)},previous,trackingPath:recruitmentTrackingPath(id)});}catch(e){return recruitmentFailure(e);}}
export async function PATCH(request:Request,ctx:Context){try{const actor=await recruitmentSession(request);const {id}=await ctx.params,body=await recruitmentBody(request);if(body.action==="RETRY"){
 const row=await prisma.recruitmentDelivery.findFirst({where:{id:String(body.deliveryId||""),event:{candidateId:id,candidate:{deletedAt:null}}}});if(!row||!["FAILED","SETUP_REQUIRED"].includes(row.status))throw new RecruitmentError("This message cannot be retried. Check provider history for uncertain sends.",409);
 const claim=await prisma.recruitmentDelivery.updateMany({where:{id:row.id,status:row.status},data:{status:"QUEUED",detail:null}});if(claim.count)await dispatchRecruitmentMessages(row.eventId);return recruitmentOk({queued:Boolean(claim.count)});
 }const candidate=await updateRecruitmentCandidate(id,body,actor);return recruitmentOk({...candidate,applicationNumber:recruitmentDisplayNumber(candidate)});}catch(e){return recruitmentFailure(e);}}

export async function DELETE(request:Request,ctx:Context){try{const actor=await recruitmentSession(request);const {id}=await ctx.params,body=await recruitmentBody(request);return recruitmentOk(await deleteRecruitmentCandidate(id,body.version,actor));}catch(e){return recruitmentFailure(e);}}
