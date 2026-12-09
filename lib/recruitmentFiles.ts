import { RecruitmentError } from "./recruitmentPolicy";
export async function recruitmentFileData(file:File,kind:string){
 if(!file.size||file.size>3*1024*1024||!["PHOTO","RESUME"].includes(kind))throw new RecruitmentError("Upload a valid photo or resume smaller than 3 MB.");
 const bytes=Buffer.from(await file.arrayBuffer()),extension=file.name.toLowerCase().split('.').pop();let type="";
 if(kind==="PHOTO"&&["jpg","jpeg"].includes(extension||"")&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)type="image/jpeg";
 if(kind==="PHOTO"&&extension==="png"&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))type="image/png";
 if(kind==="RESUME"&&extension==="pdf"&&bytes.subarray(0,5).toString()==="%PDF-")type="application/pdf";
 if(kind==="RESUME"&&extension==="docx"&&bytes.subarray(0,4).equals(Buffer.from([80,75,3,4])))type="application/vnd.openxmlformats-officedocument.wordprocessingml.document";
 if(!type)throw new RecruitmentError("Photo must be JPG/PNG. Resume must be PDF/DOCX.");
 return{kind,fileName:file.name.replace(/[^a-zA-Z0-9._ -]/g,"_").slice(0,180),fileType:type,fileSize:file.size,fileData:bytes};
}
