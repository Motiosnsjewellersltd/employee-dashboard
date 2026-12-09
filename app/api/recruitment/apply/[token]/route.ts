import { recruitmentDesignations } from "@/lib/recruitmentDesignations";
import { recruitmentActiveLink,recruitmentPublicOrigin,submitRecruitmentIntake } from "@/lib/recruitmentIntake";
import { recruitmentFailure,recruitmentOk } from "@/lib/recruitmentAccess";
import { RecruitmentError } from "@/lib/recruitmentPolicy";
export const runtime='nodejs';export const maxDuration=60;
type Context={params:Promise<{token:string}>};
export async function GET(_:Request,ctx:Context){try{await recruitmentActiveLink((await ctx.params).token);return recruitmentOk({open:true,positions:await recruitmentDesignations()});}catch(e){return recruitmentFailure(e);}}
export async function POST(request:Request,ctx:Context){try{recruitmentPublicOrigin(request);if(Number(request.headers.get('content-length')||0)>4*1024*1024)throw new RecruitmentError('Application attachments are too large.',413);const{token}=await ctx.params;await recruitmentActiveLink(token);const form=await request.formData(),text=form.get('application');if(typeof text!=='string'||text.length>100000)throw new RecruitmentError('Invalid application.');let body;try{body=JSON.parse(text);}catch{throw new RecruitmentError('Invalid application.');}const photo=form.get('photo'),resume=form.get('resume');return recruitmentOk(await submitRecruitmentIntake(token,body,{photo:photo instanceof File?photo:undefined,resume:resume instanceof File?resume:undefined},request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')?.split(',')[0]||'unknown'));}catch(e){return recruitmentFailure(e);}}
