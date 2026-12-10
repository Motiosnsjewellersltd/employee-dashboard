import {recruitmentDisplayNumber} from '@/lib/recruitmentNumber';
import {hash as hashPassword} from 'bcryptjs';
import {prisma} from '@/lib/prisma';
import {RecruitmentError,recruitmentDate,recruitmentText} from '@/lib/recruitmentPolicy';
import {requireHrPermission} from '@/lib/permissions';
export async function convertRecruitmentCandidate(id:string,body:any,actor:{id:string;name:string;role:string}){
 try{await requireHrPermission(actor.role,'hrCanAddEmployee');}catch{throw new RecruitmentError('HR is not allowed to add employees.',403);}
 const code=recruitmentText(body.employeeCode,30),branch=recruitmentText(body.branch,80).toUpperCase(),floor=recruitmentText(body.floor,80),department=recruitmentText(body.department,100,true),doj=recruitmentDate(body.doj,true),password=recruitmentText(body.password,200,true);
 if(code&&!/^\d+$/.test(code))throw new RecruitmentError('Employee ID must contain numbers only.');
 if(!['MT','JB','VN'].includes(branch))throw new RecruitmentError('Choose the employee branch.');
 if(floor&&!['Diamond','Gold','Silver','Support / Non-Floor'].includes(floor))throw new RecruitmentError('Choose a valid floor.');
 const scope=body.isFloorManager?recruitmentText(body.managerScope,40):null;
 if(body.isFloorManager&&(!['FLOOR','BRANCH','DEPARTMENT'].includes(scope||'')||scope==='FLOOR'&&!floor))throw new RecruitmentError('Choose a manager scope and floor when required.');
 const hash=await hashPassword(password,10);
 return prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "RecruitmentCandidate" WHERE "id" = ${id} FOR UPDATE`;
  const c=await tx.recruitmentCandidate.findUnique({where:{id},include:{files:true}});
  if(!c||c.deletedAt)throw new RecruitmentError('Candidate not found.',404);
  if(c.employeeId){const employee=await tx.employee.findUnique({where:{id:c.employeeId}});if(!employee||employee.deletedAt)throw new RecruitmentError('Linked employee is unavailable. Contact Admin.',409);return employee;}
  if(c.status!=='JOINED')throw new RecruitmentError('Record joining before creating the employee.');
  if(body.version!==c.version)throw new RecruitmentError('Candidate changed. Refresh before creating the employee.',409);
  const mobile=c.mobile.startsWith('91')&&c.mobile.length===12?c.mobile.slice(2):c.mobile;
  const existing=await tx.employee.findFirst({where:{OR:[{mobile},{mobile:c.mobile},...(code?[{employeeCode:code}]:[])]}});
  if(existing)throw new RecruitmentError('An employee already uses this mobile or employee ID. Review the existing record; it will not be overwritten.',409);
  const profile=c.profile as any,photo=c.files.find(f=>f.kind==='PHOTO'),resume=c.files.find(f=>f.kind==='RESUME'),joined=new Date(doj+'T00:00:00Z');
  const employee=await tx.employee.create({data:{name:recruitmentText(body.name,160,true),mobile,employeeCode:code||null,role:'EMPLOYEE',status:'ACTIVE',password:hash,mustChangePassword:true,designation:recruitmentText(body.designation||c.position,120,true),department,branch,floor:floor||null,isFloorManager:Boolean(body.isFloorManager),managerScope:scope,dob:new Date(recruitmentDate(body.dob||profile.dob,true)+'T00:00:00Z'),doj:joined,...(photo?{photoUrl:`data:${photo.fileType};base64,${Buffer.from(photo.fileData).toString('base64')}`}:{})}});
  // Employee has no email/address/education columns: retain the complete application in profile notes.
  await tx.employeeNote.create({data:{employeeId:employee.id,note:`Recruitment Application — ${recruitmentDisplayNumber(c)}\nEmail: ${c.email||''}\n${JSON.stringify(profile,null,2)}`,createdById:actor.id,createdByName:actor.name,createdByRole:actor.role as 'ADMIN'|'HR'}});
  if(resume)await tx.employeeReport.create({data:{employeeId:employee.id,title:'Recruitment Resume',fromDate:joined,toDate:joined,fileName:resume.fileName,fileType:resume.fileType,fileSize:resume.fileSize,fileData:resume.fileData,uploadedById:actor.id}});
  await tx.recruitmentCandidate.update({where:{id},data:{employeeId:employee.id,version:{increment:1}}});
  return employee;
 });
}
