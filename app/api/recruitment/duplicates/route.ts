import {recruitmentDuplicates} from '@/lib/recruitmentDuplicates';
import {recruitmentSession,recruitmentFailure,recruitmentOk} from '@/lib/recruitmentAccess';
export const runtime='nodejs';
export async function GET(request:Request){try{await recruitmentSession();const p=new URL(request.url).searchParams;return recruitmentOk(await recruitmentDuplicates((p.get('mobile')||'').slice(0,25),(p.get('email')||'').slice(0,254),(p.get('exclude')||'').slice(0,100)));}catch(e){return recruitmentFailure(e);}}
