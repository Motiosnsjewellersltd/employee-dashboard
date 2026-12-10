export const RECRUITMENT_EDUCATION=['Secondary','Senior Secondary','Graduation','Post Graduation'] as const;
export const RECRUITMENT_FORM_STEPS=['Application','Personal Details','Address','Education','Employment','Finish'] as const;
export function recruitmentEducationRows(rows:any[]=[]){const normalize=(v:string)=>v.toLowerCase().replace(/[^a-z]/g,'');const aliases:Record<string,string>={postgraduationmaster:'postgraduation',seniorsecondary:'seniorsecondary'};const key=(v:string)=>aliases[normalize(v)]||normalize(v);const known=RECRUITMENT_EDUCATION.map(qualification=>({...rows.find(r=>key(String(r?.qualification||''))===key(qualification)),qualification}));return [...known,...rows.filter(r=>!RECRUITMENT_EDUCATION.some(q=>key(q)===key(String(r?.qualification||''))))];}

export function recruitmentPassingYear(value:unknown){const match=String(value||" ").match(/^(\d{4})(?:-\d{2})?$/);return match?match[1]:String(value||"");}
const postKey=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]/g,'');
const removedPosts=new Set(['admin','administrator','hr manager','hr maneger','account manager','account maneger','accounts manager','casting','chartered accountant','charterd accountant','company secretary','compnay secretry','company secretry','digital marketing manager','driver','filling','filing','floor polisher','floor polishar','diamond assorter','gunman','helper','karigar','lakh filler','lakhfiller','lady security guard','lady securityguard','packing head','packinh head','qr supervisor','qc supervisor','repairer','reparier','setter','security supervisor','security superviser','stock incharge','stone assorter','stone puwai','stone incharge','stones incharge','stons incharge','tagging head'].map(postKey));
export function recruitmentPostLabel(value:string){return ['jewellerydesigner','jewelrydesigner','manualjewellerydesigner','manualjewellerydesinger'].includes(postKey(value))?'Manual Jewellery Designer':value.trim();}
export function recruitmentPostChoices(values:string[]){return [...new Set(values.filter(v=>v.trim()&&!removedPosts.has(postKey(v))).map(recruitmentPostLabel))].sort((a,b)=>a.localeCompare(b));}

// Keep ISO month values in storage; use month/year consistently in candidate views.
export function recruitmentMonthYear(value:unknown){const text=String(value||'');const match=text.match(/^(\d{4})-(\d{2})$/);return match?`${match[2]}/${match[1]}`:text;}
export function recruitmentPercentageInput(value:string){
 const text=value.replace(/%/g,'').replace(/[^0-9.]/g,'');
 if(text.includes('.')){const [whole,...fraction]=text.split('.');return whole.slice(0,2)+'.'+fraction.join('').slice(0,2);}
 const digits=text.slice(0,4);return digits.length>2?digits.slice(0,2)+'.'+digits.slice(2):digits;
}
