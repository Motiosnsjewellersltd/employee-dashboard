import {createHash} from 'node:crypto';
import {recruitmentPostChoices,recruitmentPostLabel} from './recruitmentForm';
import {RecruitmentError} from './recruitmentPolicy';
import {prisma} from './prisma';
const KEY='recruitment.visiblePosts.v1';
export function recruitmentPostOptions(values:string[]){const unique=new Map<string,string>();for(const value of values){const label=recruitmentPostLabel(value||'');if(label&&!unique.has(label.toLowerCase()))unique.set(label.toLowerCase(),label);}return [...unique.values()].sort((a,b)=>a.localeCompare(b));}
function revision(value:string|null){return createHash('sha256').update(value===null?'not-configured':value).digest('hex');}
function selectedPosts(value:string|null,allPositions:string[]){
 if(value===null)return recruitmentPostChoices(allPositions);
 let saved:unknown;try{saved=JSON.parse(value);}catch{throw new RecruitmentError('Recruitment post settings could not be read. Contact Admin.',503);}
 if(!Array.isArray(saved)||saved.length>500||saved.some(p=>typeof p!=='string'))throw new RecruitmentError('Recruitment post settings are invalid. Contact Admin.',503);
 const selected=new Set((saved as string[]).map(p=>p.toLowerCase()));return allPositions.filter(p=>selected.has(p.toLowerCase()));
}
export async function recruitmentPostSettings(db:Pick<typeof prisma,'employee'|'permissionSetting'>=prisma){
 const[rows,setting]=await Promise.all([db.employee.findMany({where:{deletedAt:null},distinct:['designation'],select:{designation:true}}),db.permissionSetting.findUnique({where:{key:KEY}})]);
 const allPositions=recruitmentPostOptions(rows.map(r=>r.designation||'')),value=setting?.value??null;
 return{allPositions,positions:selectedPosts(value,allPositions),revision:revision(value)};
}
export async function recruitmentDesignations(){return(await recruitmentPostSettings()).positions;}
export async function saveRecruitmentPosts(body:any,actor:{role:string}){
 if(actor.role!=='ADMIN')throw new RecruitmentError('Only Admin can change recruitment posts.',403);
 if(!Array.isArray(body?.positions)||body.positions.length>500||body.positions.some((p:unknown)=>typeof p!=='string'||p.length>120))throw new RecruitmentError('Choose valid posts from the designation list.');
 return prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(164902830)`;
  const settings=await recruitmentPostSettings(tx);
  if(body.revision!==settings.revision)throw new RecruitmentError('Post settings changed elsewhere. Close and reopen Post Settings before saving.',409);
  const requested=body.positions as string[];
  if(new Set(requested).size!==requested.length||requested.some(p=>!settings.allPositions.includes(p)))throw new RecruitmentError('Choose valid posts from the current designation list.');
  const value=JSON.stringify(settings.allPositions.filter(p=>requested.includes(p)));
  await tx.permissionSetting.upsert({where:{key:KEY},create:{key:KEY,value},update:{value}});
  return{...settings,positions:JSON.parse(value) as string[],revision:revision(value)};
 });
}
