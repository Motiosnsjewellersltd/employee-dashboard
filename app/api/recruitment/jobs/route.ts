import { recruitmentSession,recruitmentFailure,recruitmentOk } from "@/lib/recruitmentAccess";
import { RecruitmentError } from "@/lib/recruitmentPolicy";
import { authenticateRecruitmentScheduler } from "@/lib/recruitmentSchedulerAuth";
import { dispatchRecruitmentMessages,queueRecruitmentReminders } from "@/lib/recruitmentMessages";
export const runtime="nodejs";export const maxDuration=60;
export async function POST(request:Request){try{if(request.headers.has("authorization")){if(!await authenticateRecruitmentScheduler(request))throw new RecruitmentError("Unauthorized scheduler.",401);}else await recruitmentSession(request);const reminders=await queueRecruitmentReminders();return recruitmentOk({reminders,...await dispatchRecruitmentMessages()});}catch(e){return recruitmentFailure(e);}}
