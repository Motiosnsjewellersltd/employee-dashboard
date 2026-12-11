import {recruitmentSession,recruitmentOk,recruitmentBody,recruitmentFailure} from '@/lib/recruitmentAccess';
import {recruitmentPostSettings,saveRecruitmentPosts} from '@/lib/recruitmentDesignations';
export const runtime='nodejs';
export async function GET(){try{const actor=await recruitmentSession(),settings=await recruitmentPostSettings();return recruitmentOk(actor.role==='ADMIN'?settings:{positions:settings.positions});}catch(e){return recruitmentFailure(e);}}
export async function POST(request:Request){try{const actor=await recruitmentSession(request);return recruitmentOk(await saveRecruitmentPosts(await recruitmentBody(request),actor));}catch(e){return recruitmentFailure(e);}}
