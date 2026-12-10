import {recruitmentTrackingView} from '@/lib/recruitmentTracking';
import {recruitmentFailure,recruitmentOk} from '@/lib/recruitmentAccess';
export const runtime='nodejs';
export async function GET(_:Request,ctx:{params:Promise<{token:string}>}){try{return recruitmentOk(await recruitmentTrackingView((await ctx.params).token));}catch(e){return recruitmentFailure(e);}}
