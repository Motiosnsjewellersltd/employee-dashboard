import type {Prisma} from '@prisma/client';
export function recruitmentDisplayNumber(candidate:{applicationNumber:string;publicApplicationNumber?:string|null}){return candidate.publicApplicationNumber||candidate.applicationNumber;}
export async function allocateRecruitmentNumber(tx:Prisma.TransactionClient,now=new Date()){
 const row=await tx.recruitmentSequence.upsert({where:{id:'applications'},create:{id:'applications',value:1},update:{value:{increment:1}}});
 const year=new Intl.DateTimeFormat('en',{timeZone:'Asia/Kolkata',year:'numeric'}).format(now);
 return `MSJCN-${year}-${String(row.value).padStart(5,'0')}`;
}

export async function lockRecruitmentNumber(tx:Prisma.TransactionClient){await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(164902829)`;}
