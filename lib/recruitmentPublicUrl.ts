// Use the permanent production alias, never an individual Vercel deployment URL.
export const RECRUITMENT_PUBLIC_ORIGIN='https://employee-dashboard-five-black.vercel.app';
export function recruitmentPublicTrackingUrl(path:string){return new URL(path,RECRUITMENT_PUBLIC_ORIGIN).href;}
export function normalizeRecruitmentTrackingLinks(body:string){return body.replace(/https:\/\/employee-dashboard[a-z0-9-]*\.vercel\.app(\/apply\/status\/[A-Za-z0-9_.-]+)/gi,(_,path:string)=>recruitmentPublicTrackingUrl(path));}
