import { prisma } from './prisma';
export async function recruitmentDesignations(){const rows=await prisma.employee.findMany({where:{deletedAt:null},distinct:['designation'],select:{designation:true}});return [...new Set(rows.map(r=>(r.designation||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));}
