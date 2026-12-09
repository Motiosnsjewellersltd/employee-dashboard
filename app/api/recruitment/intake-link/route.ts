import { prisma } from "@/lib/prisma";
import { recruitmentSession,recruitmentOk,recruitmentBody,recruitmentFailure } from "@/lib/recruitmentAccess";
import { manageRecruitmentLink } from "@/lib/recruitmentIntake";
export const runtime='nodejs';
export async function GET(){try{await recruitmentSession();const link=await prisma.recruitmentIntakeLink.findFirst({orderBy:{createdAt:'asc'}});return recruitmentOk(link?{token:link.token,active:link.active}:null);}catch(e){return recruitmentFailure(e);}}
export async function POST(request:Request){try{const actor=await recruitmentSession(request),body=await recruitmentBody(request);const link=await manageRecruitmentLink(body.action,actor.name);return recruitmentOk(link?{token:link.token,active:link.active}:null);}catch(e){return recruitmentFailure(e);}}
