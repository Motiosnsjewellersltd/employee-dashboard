import {recruitmentSession,recruitmentBody,recruitmentOk,recruitmentFailure} from '@/lib/recruitmentAccess';
import {convertRecruitmentCandidate} from '@/lib/recruitmentConversion';
import {employeeSelect} from '@/lib/utils';
export const runtime='nodejs';export const maxDuration=60;
export async function POST(request:Request,ctx:{params:Promise<{id:string}>}){try{const actor=await recruitmentSession(request),body=await recruitmentBody(request);return recruitmentOk({employee:employeeSelect(await convertRecruitmentCandidate((await ctx.params).id,body,actor))});}catch(e){return recruitmentFailure(e);}}
