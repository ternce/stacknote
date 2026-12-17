import { useEffect, useRef, useState } from 'react'
import type { Attachment } from '../types'
import { deleteAttachmentNative, readAttachmentNative, saveAttachmentNative } from '../storage'

const uid=()=>Math.random().toString(36).slice(2,10)

export function AttachmentEditor({ itemKey, value, onChange }: { itemKey:string; value:Attachment[]; onChange:(v:Attachment[])=>void }) {
  const inputRef=useRef<HTMLInputElement>(null)
  const [busy,setBusy]=useState(false)
  const addFiles=async(files:File[])=>{
    if(!files.length)return; setBusy(true)
    try{
      const added:Attachment[]=[]
      for(const f of files){
        const bytes=Array.from(new Uint8Array(await f.arrayBuffer()))
        const r=await saveAttachmentNative(itemKey,f.name,f.type||'application/octet-stream',bytes)
        added.push({id:uid(),name:f.name,path:r.path,mime:f.type||'application/octet-stream',size:f.size,createdAt:new Date().toISOString()})
      }
      onChange([...value,...added])
    } finally { setBusy(false) }
  }
  const remove=async(a:Attachment)=>{ try{await deleteAttachmentNative(a.path)}catch{} onChange(value.filter(x=>x.id!==a.id)) }
  return <div onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='copy'}} onDrop={e=>{e.preventDefault();void addFiles(Array.from(e.dataTransfer.files))}} className="rounded-xl border border-dashed border-[rgba(255,255,255,.11)] bg-[rgba(255,255,255,.02)] p-3">
    <input ref={inputRef} type="file" multiple className="hidden" onChange={e=>void addFiles(Array.from(e.target.files??[]))}/>
    <div className="flex items-center justify-between gap-3"><div><div className="text-[11px] text-[#8f9aab]">Attachments</div><div className="text-[10px] text-[#374153] mt-0.5">Drop screenshots, .txt, .json, .sql, logs or documents here.</div></div><button type="button" disabled={busy} onClick={()=>inputRef.current?.click()} className="px-3 py-1.5 rounded-lg text-[11px] text-[#9cc1ee] bg-[rgba(214,173,58,.1)] border border-[rgba(214,173,58,.18)]">{busy?'Saving…':'Add files'}</button></div>
    {value.length>0&&<div className="mt-3 space-y-1.5">{value.map(a=><div key={a.id} className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[rgba(0,0,0,.2)]"><span className="text-[11px] text-[#aab4c3] truncate flex-1">{a.name}</span><span className="text-[10px] text-[#374153]">{Math.max(1,Math.round(a.size/1024))} KB</span><button type="button" onClick={()=>void remove(a)} className="text-[10px] text-red-400">Remove</button></div>)}</div>}
  </div>
}

function Preview({a}:{a:Attachment}){
 const [url,setUrl]=useState<string|null>(null)
 useEffect(()=>{let dead=false;let u=''; if(a.mime.startsWith('image/')) readAttachmentNative(a.path).then(bytes=>{if(dead)return;u=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:a.mime}));setUrl(u)}).catch(()=>{}); return()=>{dead=true;if(u)URL.revokeObjectURL(u)}},[a.path,a.mime])
 return <div className="rounded-lg border border-[rgba(255,255,255,.06)] overflow-hidden bg-[rgba(0,0,0,.2)]">{url&&<img src={url} alt={a.name} className="max-h-48 w-full object-contain bg-black/20"/>}<div className="px-3 py-2 flex items-center gap-2"><span className="text-[11px] text-[#aab4c3] truncate">{a.name}</span><span className="ml-auto text-[10px] text-[#374153]">{Math.max(1,Math.round(a.size/1024))} KB</span><button type="button" onClick={()=>navigator.clipboard.writeText(a.path).catch(()=>{})} className="text-[10px] text-[#d6ad3a]">Copy path</button></div></div>
}
export function AttachmentList({attachments}:{attachments?:Attachment[]}){if(!attachments?.length)return null;return <div className="mt-5 pt-4 border-t border-[rgba(255,255,255,.05)]"><div className="text-[10px] text-[#374153] uppercase tracking-widest mb-2">Attachments · {attachments.length}</div><div className="grid grid-cols-2 gap-2">{attachments.map(a=><Preview key={a.id} a={a}/>)}</div></div>}
