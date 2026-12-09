declare function qrcode(typeNumber:number,errorCorrectionLevel:string):{addData(value:string):void;make():void;getModuleCount():number;isDark(row:number,col:number):boolean};
export = qrcode;
