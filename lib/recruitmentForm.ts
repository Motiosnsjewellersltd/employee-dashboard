export const RECRUITMENT_EDUCATION=['Secondary','Senior Secondary','Graduation','Post Graduation'] as const;
export const RECRUITMENT_FORM_STEPS=['Application','Personal Details','Address','Education','Employment','Finish'] as const;
export function recruitmentEducationRows(rows:any[]=[]){const normalize=(v:string)=>v.toLowerCase().replace(/[^a-z]/g,'');const aliases:Record<string,string>={postgraduationmaster:'postgraduation',seniorsecondary:'seniorsecondary'};const key=(v:string)=>aliases[normalize(v)]||normalize(v);const known=RECRUITMENT_EDUCATION.map(qualification=>({...rows.find(r=>key(String(r?.qualification||''))===key(qualification)),qualification}));return [...known,...rows.filter(r=>!RECRUITMENT_EDUCATION.some(q=>key(q)===key(String(r?.qualification||''))))];}

export function recruitmentPassingYear(value:unknown){const match=String(value||" ").match(/^(\d{4})(?:-\d{2})?$/);return match?match[1]:String(value||"");}
const postKey=(value:string)=>value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const removedPosts=new Set(['admin','administrator','hr manager','hr maneger','account manager','account maneger','accounts manager','casting','chartered accountant','charterd accountant','chartered accountent','charterd accountent','chartereted accountant','chartereted accountent','company secretary','companry secretary','companry secretry','compnay secretry','company secretry','comapny secretary','company secreatary','company secretery','production executive','producation executive','producation excutive','production excutive','digital marketing manager','driver','filling','filing','floor polisher','floor polishar','diamond assorter','gunman','helper','karigar','lakh filler','lakhfiller','lady security guard','lady securityguard','packing head','packinh head','qr supervisor','qc supervisor','repairer','reparier','setter','security supervisor','security superviser','stock incharge','stone assorter','stone puwai','stone incharge','stones incharge','stons incharge','tagging head'].map(postKey));
export function recruitmentPostLabel(value:string){return ['jewellerydesigner','jewelrydesigner','manualjewellerydesigner','manualjewellerydesinger'].includes(postKey(value))?'Manual Jewellery Designer':value.trim();}
// Recruitment-only exclusions: catch one extra, missing, substituted or swapped
// letter in these three titles without removing distinct roles (e.g. Production Manager).
const restrictedRecruitmentTitles=['Chartered Accountant','Company Secretary','Production Executive'].map(postKey);
function oneTitleTypo(a:string,b:string):boolean{
 if(a===b)return true;
 if(Math.abs(a.length-b.length)>1)return false;
 if(a.length>b.length)return oneTitleTypo(b,a);
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1)||(i+1<a.length&&a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function removedRecruitmentPost(value:string):boolean{
 const key=postKey(value);
 return removedPosts.has(key)||restrictedRecruitmentTitles.some(title=>oneTitleTypo(key,title));
}
export function recruitmentPostChoices(values:string[]){return [...new Set(values.filter(v=>v.trim()&&!removedRecruitmentPost(v)).map(recruitmentPostLabel))].sort((a,b)=>a.localeCompare(b));}

// Keep ISO month values in storage; use month/year consistently in candidate views.
export function recruitmentMonthYear(value:unknown){const text=String(value||'');const match=text.match(/^(\d{4})-(\d{2})$/);return match?`${match[2]}/${match[1]}`:text;}
export function recruitmentPercentageInput(value:string){const digits=value.replace(/\D/g,'').slice(0,4);return digits.length>=2?digits.slice(0,2)+'.'+digits.slice(2):digits;}
