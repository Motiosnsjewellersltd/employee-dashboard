"use client";
import { useEffect,useState } from 'react';
import RecruitmentSubmissionSuccess from './RecruitmentSubmissionSuccess';
import {recruitmentPublicTrackingUrl} from '@/lib/recruitmentPublicUrl';
import RecruitmentApplication from './RecruitmentApplication';
import FourDotsLoader from './FourDotsLoader';
import styles from './Recruitment.module.css';
export default function RecruitmentPublicApplication({token}:{token:string}){
 const[state,setState]=useState<'LOADING'|'OPEN'|'CLOSED'>('LOADING'),[receipt,setReceipt]=useState(''),[error,setError]=useState(''),[positions,setPositions]=useState<string[]>([]),[trackingPath,setTrackingPath]=useState(''),[successOpen,setSuccessOpen]=useState(false);
 useEffect(()=>{const abort=new AbortController();fetch(`/api/recruitment/apply/${token}`,{cache:'no-store',signal:abort.signal}).then(async r=>{const data=await r.json();if(!r.ok||!data.ok)throw Error(data.error||'Application unavailable.');setPositions(data.data.positions||[]);setState('OPEN');}).catch(e=>{if(!abort.signal.aborted){setError(e.message);setState('CLOSED');}});return()=>abort.abort();},[token]);
 if(state==='LOADING')return <main className={styles.publicApplication}><FourDotsLoader label="Opening application…"/></main>;
 if(state==='CLOSED'||receipt)return <><main className={`${styles.publicApplication} ${styles.root}`} data-no-translate><header className={styles.applicationBrand}><img src="/motisons-logo.png" alt="Motisons Jewellers"/><h1>{receipt?'Application Submitted':'Application Unavailable'}</h1></header><p>{receipt?'Thank you. Your application has been received by our HR team.':error}</p>{receipt&&<><p>Application ID: <strong>{receipt}</strong></p><p>Save your tracking link to check your application and interview schedule.</p>{trackingPath&&<a className={styles.trackingLink} href={recruitmentPublicTrackingUrl(trackingPath)}>Track My Application</a>}</>}</main>{receipt&&successOpen&&<RecruitmentSubmissionSuccess number={receipt} trackingPath={trackingPath} onClose={()=>setSuccessOpen(false)}/>}</>;
 return <RecruitmentApplication intake={{token}} positions={positions} departments={['Sales','Accounts','Back Office','Designing','Other']} onClose={()=>{}} onSaved={(id,path)=>{setReceipt(id);setTrackingPath(path||'');setSuccessOpen(true);}}/>;
}
