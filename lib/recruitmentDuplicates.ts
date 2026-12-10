import {recruitmentDisplayNumber} from '@/lib/recruitmentNumber';
import {prisma} from '@/lib/prisma';
import {recruitmentMobile,recruitmentEmail} from '@/lib/recruitmentPolicy';
export async function recruitmentDuplicates(mobile:unknown,email:unknown,excludeId=''){
 const OR:any[]=[];try{if(mobile)OR.push({mobile:recruitmentMobile(mobile)});}catch{}try{const value=recruitmentEmail(email);if(value)OR.push({email:{equals:value,mode:'insensitive'}});}catch{}
 if(!OR.length)return [];
 const rows=await prisma.recruitmentCandidate.findMany({where:{OR,...(excludeId?{id:{not:excludeId}}:{})},select:{id:true,applicationNumber:true,publicApplicationNumber:true,firstName:true,lastName:true,position:true,status:true,createdAt:true,deletedAt:true,interviews:{orderBy:{createdAt:'desc'},take:5,select:{scheduledAt:true,recommendation:true,cancelledAt:true}}},orderBy:{createdAt:'desc'},take:20});return rows.map(r=>({...r,applicationNumber:recruitmentDisplayNumber(r)}));
}
