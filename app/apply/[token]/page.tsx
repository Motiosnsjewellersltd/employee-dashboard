import type { Metadata } from 'next';
import RecruitmentPublicApplication from '@/app/components/RecruitmentPublicApplication';
export const metadata:Metadata={title:'Apply for Employment | Motisons Jewellers',robots:{index:false,follow:false},referrer:'no-referrer'};
export default async function CandidateApplication({params}:{params:Promise<{token:string}>}){return <RecruitmentPublicApplication token={(await params).token}/>;}
