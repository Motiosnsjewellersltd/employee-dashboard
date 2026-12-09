import { recruitmentPostChoices } from './recruitmentForm';
import { prisma } from './prisma';
export async function recruitmentDesignations(){const rows=await prisma.employee.findMany({where:{deletedAt:null},distinct:['designation'],select:{designation:true}});return recruitmentPostChoices(rows.map(r=>r.designation||''));}
