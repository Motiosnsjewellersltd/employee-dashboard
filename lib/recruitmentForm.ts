export const RECRUITMENT_EDUCATION=['Secondary','Senior Secondary','Graduation','Post Graduation'] as const;
export const RECRUITMENT_FORM_STEPS=['Application','Personal Details','Address','Education','Employment','Finish'] as const;
export function recruitmentEducationRows(rows:any[]=[]){const normalize=(v:string)=>v.toLowerCase().replace(/[^a-z]/g,'');const aliases:Record<string,string>={postgraduationmaster:'postgraduation',seniorsecondary:'seniorsecondary'};const key=(v:string)=>aliases[normalize(v)]||normalize(v);const known=RECRUITMENT_EDUCATION.map(qualification=>({...rows.find(r=>key(String(r?.qualification||''))===key(qualification)),qualification}));return [...known,...rows.filter(r=>!RECRUITMENT_EDUCATION.some(q=>key(q)===key(String(r?.qualification||''))))];}

export function recruitmentPassingYear(value:unknown){const match=String(value||" ").match(/^(\d{4})(?:-\d{2})?$/);return match?match[1]:String(value||"");}
