import {recruitmentPendingDocuments} from '@/lib/recruitmentJoining';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {recruitmentPublicTrackingUrl} from '@/lib/recruitmentPublicUrl';
import {recruitmentDisplayNumber} from '@/lib/recruitmentNumber';
import {prisma} from '@/lib/prisma';
import {RecruitmentError} from '@/lib/recruitmentPolicy';
function secret(){const key=process.env.JWT_SECRET;if(!key)throw new RecruitmentError('Tracking is unavailable. Configure JWT_SECRET.',503);return key;}
function signature(id:string){return createHmac('sha256',secret()).update('motisons-recruitment-tracking-v1:'+id).digest('base64url');}
export function recruitmentTrackingPath(id:string){if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id))throw new RecruitmentError('Invalid candidate.');return '/apply/status/'+id+'.'+signature(id);}
export function recruitmentTrackingUrl(id:string){return recruitmentPublicTrackingUrl(recruitmentTrackingPath(id));}
export async function recruitmentTrackingView(token:string){
 const fail=()=>new RecruitmentError('This tracking link is unavailable. Please contact HR.',404);
 const parts=token.split('.');if(parts.length!==2||!/^[a-zA-Z0-9_-]{1,100}$/.test(parts[0])||!/^[a-zA-Z0-9_-]{43}$/.test(parts[1]))throw fail();
 const expected=Buffer.from(signature(parts[0])),received=Buffer.from(parts[1]);if(!timingSafeEqual(expected,received))throw fail();
 const c=await prisma.recruitmentCandidate.findUnique({where:{id:parts[0]},select:{applicationNumber:true,publicApplicationNumber:true,firstName:true,lastName:true,position:true,status:true,createdAt:true,updatedAt:true,deletedAt:true,profile:true,interviews:{orderBy:{createdAt:'desc'},select:{scheduledAt:true,location:true,mode:true,cancelledAt:true}},events:{orderBy:{createdAt:'desc'},select:{kind:true,status:true,createdAt:true}}}});
 if(!c||c.deletedAt)throw fail();
 // Explicit public allowlist: never return contact details, files, remarks or recommendations.
 const joining=(c.profile as any)?.joining;
 return {applicationNumber:recruitmentDisplayNumber(c),name:`${c.firstName} ${c.lastName}`.trim(),position:c.position,status:c.status,pendingDocuments:recruitmentPendingDocuments(c.status,c.profile),receivedAt:c.createdAt,updatedAt:c.updatedAt,interviews:c.interviews.map(i=>({scheduledAt:i.scheduledAt,location:i.location,mode:i.mode,superseded:Boolean(i.cancelledAt)})),joining:joining?{scheduledAt:joining.scheduledAt,location:joining.location}:null,history:c.events.filter(e=>!e.kind.startsWith('REMINDER')&&e.kind!=='TRACKING_LINK').map(e=>({status:e.status,kind:e.kind,at:e.createdAt}))};
}
