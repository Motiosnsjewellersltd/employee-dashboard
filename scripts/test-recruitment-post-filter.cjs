// Focused regression test using the actual shared filter, designation query,
// public API and intake validation. All employee/DB data is mocked.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const blocked=['CHARTERED ACCOUNTANT','COMPANRY SECRETARY','COMPANY SECRETARY','PRODUCTION EXECUTIVE','Chartereted Accountent','Comapny Secretary','Producation Executive','  Chartered   Accountant  ','CHARTERED-ACCOUNTANT','ＣＯＭＰＡＮＹ ＳＥＣＲＥＴＡＲＹ','Production Exeuctive','Production Excutive','Company Secretery','Chartered Accountnt'];
const allowed=['Accounts Executive','Back Office Executive','CAD DESIGNER','CASHIER','CORPORATE TRAINER','CRE','CRM','DIGITAL MARKETING EXECUTIVE','FRONT DESK EXECUTIVE','MANAGEMENT TRAINEE','MEMBERSHIP HEAD','MIS EXECUTIVE','PANTRY BOY','PRODUCTION MANAGER','Sales Executive'];
const raw=[...blocked,...allowed,'Jewellery Designer','ADMIN','HR Manager','Account Manager','Casting','Driver','', 'Sales Executive'];
const expected=[...allowed,'Manual Jewellery Designer'].sort((a,b)=>a.localeCompare(b));
const token='a'.repeat(64);let queried=0;
const prisma={permissionSetting:{findUnique:async()=>null},employee:{findMany:async args=>{queried++;assert.equal(args.where.deletedAt,null);assert.equal(args.select.designation,true);return raw.map(designation=>({designation}));}},recruitmentIntakeLink:{findUnique:async()=>({id:'mock-link',token,active:true})}};
const modules=new Map();
function load(file){if(modules.has(file))return modules.get(file);const module={exports:{}};modules.set(file,module.exports);const source=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS},reportDiagnostics:true});assert.equal((source.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,file);vm.runInNewContext(source.outputText,{module,exports:module.exports,process:{env:{JWT_SECRET:'only-for-mocked-test'}},require:n=>{if(n==='./prisma'||n==='@/lib/prisma')return{prisma};if(n==='@/lib/auth')return{requireSession:async()=>({role:'HR'})};if(n==='./recruitmentMessages')return{queueRecruitmentEvent:async()=>{throw Error('Unexpected write')},dispatchRecruitmentMessages:async()=>{throw Error('Unexpected send')}};if(n.startsWith('@/'))return load(n.slice(2)+'.ts');if(n.startsWith('.'))return load(path.posix.join(path.posix.dirname(file),n)+'.ts');return require(n)},Date,Intl,Buffer,Response,Request,File,URL,console},{filename:file});return module.exports;}
(async()=>{
 const {recruitmentPostChoices}=load('lib/recruitmentForm.ts');
 assert.deepEqual(Array.from(recruitmentPostChoices(raw)),expected);
 for(const title of blocked)assert.deepEqual(Array.from(recruitmentPostChoices([title])),[],title);
 const {recruitmentDesignations}=load('lib/recruitmentDesignations.ts');assert.deepEqual(Array.from(await recruitmentDesignations()),expected);
 const api=load('app/api/recruitment/apply/[token]/route.ts');const response=await api.GET(new Request('https://test.example/api/recruitment/apply/'+token),{params:Promise.resolve({token})});assert.equal(response.status,200);assert.deepEqual((await response.json()).data.positions,expected);assert.match(response.headers.get('Cache-Control')||'',/no-store/);
 const intake=load('lib/recruitmentIntake.ts');const files={photo:new File(['photo'],'live.jpg'),resume:new File(['resume'],'resume.pdf')};
 for(const position of blocked)await assert.rejects(()=>intake.submitRecruitmentIntake(token,{requestId:'request-id-1234567890',position},files,'mock-ip'),/Choose a post from the available designations/);
 assert(queried>=blocked.length+2);
 const form=fs.readFileSync(path.join(root,'app/components/RecruitmentApplication.tsx'),'utf8');assert.match(form,/positions.*map\(recruitmentPostLabel\)/);assert(!form.includes('posts=recruitmentPostChoices('));assert.match(form,/posts\.map\(/);
 console.log('PASS: screenshot titles and spelling variants excluded in shared dropdown filter and actual QR API, rejected on public submission; Production Manager, Accounts Executive and other legitimate options retained.');
})().catch(e=>{console.error(e);process.exitCode=1});
