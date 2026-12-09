"use client";
import { useEffect,useRef,type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./Recruitment.module.css";
export default function RecruitmentDialog({title,onClose,children,printable=false}:{title:string;onClose:()=>void;children:ReactNode;printable?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),close=useRef(onClose);close.current=onClose;
 useEffect(()=>{const previous=document.activeElement,overflow=document.body.style.overflow;document.body.style.overflow="hidden";dialog.current?.showModal();return()=>{dialog.current?.close();document.body.style.overflow=overflow;if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();};},[]);
 return createPortal(<dialog ref={dialog} data-no-translate data-recruitment-print={printable?"true":undefined} className={styles.dialog} aria-label={title} onCancel={event=>{event.preventDefault();close.current();}}><header className={styles.dialogHeader}><h2>{title}</h2><button type="button" className="light" aria-label="Close" onClick={()=>close.current()}>×</button></header><div className={styles.dialogBody}>{children}</div></dialog>,document.body);
}
