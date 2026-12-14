(() => {
 const pick=$('#pick'),zone=$('#dropzone'),bar=$('#imported')
 const nodes=(root,name)=>Array.from(root.getElementsByTagNameNS('*',name))
 const attr=(el,key)=>Array.from(el?.attributes||[]).find(a=>a.localName===key)?.value
 const limit='This file is too large or complex. Split it into smaller parts.'
 const guard=ok=>{if(!ok)throw new RangeError(limit)}
 const quote=value=>/[\t\n\r"]|^\s|\s$/.test(value)?'"'+value.replaceAll('"','""')+'"':value
 const relative=(root,path)=>new URL(path,'https://local.invalid/'+root+'/').pathname.slice(1)
 let job=0,original=''
 async function readPDF(buffer){
  const pdf=await import('./lib/reader.mjs')
  pdf.GlobalWorkerOptions.workerSrc=new URL('lib/pdf.worker.min.mjs',document.baseURI).href
  const task=pdf.getDocument({data:buffer,isEvalSupported:false,useSystemFonts:true})
  try{
   const doc=await task.promise,parts=[]
   guard(doc.numPages<=300)
   let length=0,skipped=0
   for(let i=1;i<=doc.numPages;i++){
    const page=await doc.getPage(i),content=await page.getTextContent()
    let text='',last=null
    for(const item of content.items){
     if(typeof item.str!=='string')continue
     if(last&&!text.endsWith('\n')){
      const delta=Math.abs(item.transform[5]-last.transform[5])
      if(delta>Math.max(3,item.height*.6))text+='\n'
      else if(item.transform[4]-last.transform[4]-last.width>item.height*.18&&!/\s$/.test(text))text+=' '
     }
     text+=item.str+(item.hasEOL?'\n':'');last=item
    }
    length+=text.length;guard(length<=500000)
    if(text.trim())parts.push(text.trim());else skipped++
    page.cleanup()
   }
   return {text:parts.join('\n\n---\n\n'),mode:0,note:skipped?`${skipped} pages without text skipped`:'Check PDF reading order'}
  }finally{await task.destroy()}
 }
 async function extract(file,kind){
  const buffer=await file.arrayBuffer()
  if(kind==='pdf')return readPDF(buffer)
  if(['csv','tsv','txt','md'].includes(kind)){
   guard(buffer.byteLength<=2000000)
   const bom=buffer.byteLength<2?0:new DataView(buffer).getUint16(0,true),encoding=bom===65534?'utf-16be':bom===65279?'utf-16le':'utf-8'
   let text
   try{text=new TextDecoder(encoding,{fatal:true}).decode(buffer)}catch{throw new RangeError('Save the text file as UTF-8, then import again.')}
   return {text,mode:['csv','tsv'].includes(kind)?1:0,delimiter:kind==='tsv'?'tab':'auto'}
  }
  const zip=await JSZip.loadAsync(buffer),items=Object.values(zip.files)
  guard(items.length<=5000&&items.reduce((n,f)=>n+(f._data?.uncompressedSize||0),0)<=80000000)
  async function read(path){
   const raw=await zip.file(path).async('string')
   guard(raw.length<=15000000)
   if(/<!DOCTYPE/i.test(raw))throw Error()
   const doc=new DOMParser().parseFromString(raw,'application/xml')
   if(doc.querySelector('parsererror'))throw Error()
   return doc
  }
  if(kind==='xlsx'||kind==='ods'){
   const book=XLSX.read(buffer,{type:'array',cellHTML:false,cellFormula:false}),groups=[]
   let count=0
   book.SheetNames.forEach((name,i)=>{
    const sheet=book.Sheets[name]
    if(book.Workbook?.Sheets?.[i]?.Hidden||!sheet?.['!ref'])return
    const {s,e}=XLSX.utils.decode_range(sheet['!ref'])
    count+=(e.r-s.r+1)*(e.c-s.c+1)
    guard(count<=100000&&e.c-s.c<256)
    const table=XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:'',blankrows:false})
    if(table.length)groups.push({name,text:table.map(r=>r.map(v=>quote(String(v))).join('\t')).join('\n')})
   })
   return {mode:1,text:groups.map(g=>(groups.length>1?quote(g.name)+'\n':'')+g.text).join('\n'),delimiter:'tab',note:groups.length>1?'Visible sheets stacked · saved values only':'Saved values only'}
  }
  const parts=[]
  if(kind==='pptx'){
   const deck=await read('ppt/presentation.xml'),rels=await read('ppt/_rels/presentation.xml.rels')
   const paths=new Map(nodes(rels,'Relationship').map(r=>[attr(r,'Id'),attr(r,'Target')]))
   for(const slide of nodes(deck,'sldId')){
    const key=Array.from(slide.attributes).find(a=>a.localName==='id'&&a.namespaceURI)?.value
    const doc=await read(relative('ppt',paths.get(key)))
    if(attr(doc.documentElement,'show')==='0')continue
    const lines=nodes(doc,'p').map(p=>nodes(p,'*').map(n=>n.localName==='t'?n.textContent:n.localName==='br'?'\n':'').join('').trim()).filter(Boolean)
    if(lines.length)parts.push(lines.join('\n'))
   }
  }else if(kind==='odt'||kind==='odp'){
   const doc=await read('content.xml')
   for(const section of kind==='odp'?nodes(doc,'page'):[doc]){
    const lines=nodes(section,'*').filter(el=>['p','h'].includes(el.localName)).map(p=>(p.localName==='h'?'## ':'')+p.textContent.trim()).filter(Boolean)
    if(kind==='odp'&&!lines.length)lines.push(...nodes(section,'desc').map(el=>el.textContent.trim()).filter(Boolean))
    if(lines.length)parts.push(lines.join('\n'))
   }
  }else{
   const doc=await read('word/document.xml'),extras={header:[],footer:[]}
   if(zip.file('word/_rels/document.xml.rels')){
    const rels=nodes(await read('word/_rels/document.xml.rels'),'Relationship')
    for(const type of ['header','footer'])for(const ref of nodes(doc,type+'Reference')){
     const rel=rels.find(r=>attr(r,'Id')===attr(ref,'id')),path=relative('word',attr(rel,'Target'))
     if(!zip.file(path))continue
     for(const p of nodes(await read(path),'p')){
      const text=nodes(p,'t').map(t=>t.textContent).join('').trim()
      if(text&&!extras[type].includes(text))extras[type].push(text)
     }
    }
   }
   let lines=extras.header.slice()
   function flush(){if(lines.length)parts.push(lines.join('\n'));lines=[]}
   for(const p of nodes(doc,'p')){
    if(nodes(p,'pageBreakBefore').length)flush()
    const style=attr(nodes(p,'pStyle')[0],'val')||''
    const prefix=/^(title|heading1)$/i.test(style)?'# ':/heading/i.test(style)?'## ':nodes(p,'numPr').length?'• ':''
    let text=''
    for(const n of nodes(p,'*')){
     let ancestor=n.parentElement
     while(ancestor&&ancestor.localName!=='p')ancestor=ancestor.parentElement
     if(ancestor!==p)continue
     if(n.localName==='t')text+=n.textContent
     if(n.localName==='tab')text+='\t'
     if(n.localName==='br')text+=attr(n,'type')==='page'?'\f':'\n'
    }
    text.split('\f').forEach((part,i)=>{if(i)flush();if(part.trim())lines.push(prefix+part.trim())})
   }
   lines.push(...extras.footer);flush()
  }
  return {mode:['pptx','odp'].includes(kind)?2:0,text:parts.join('\n\n---\n\n')}
 }
 function discard(){return !importedFile||input.value===original||confirm('Discard edits to this imported file? Download first to keep them.')}
 function restore(){
  const d=draftSnapshot
  job++;importedFile='';bar.hidden=true;draftSnapshot=null
  input.value=d.text;sample=d.sample;theme=d.theme;settings[1].delimiter=d.delimiter
  switchMode(d.mode);show(d.index)
 }
 $('#restore').onclick=()=>{if(discard())restore()}
 async function load(file){
  if(!file)return
  const current=++job,kind=file.name.split('.').pop().toLowerCase()
  if(!pick.accept.split(',').includes('.'+kind))return notify('Choose DOCX, PPTX, XLSX, PDF, ODT, ODS, ODP, TXT, MD, CSV or TSV.')
  if(!file.size||file.size>20971520)return notify('Choose a non-empty file up to 20 MB.')
  notify('Reading '+file.name+'…')
  try{
   const result=await extract(file,kind)
   if(current!==job)return
   const text=result.text.replace(/\r\n?/g,'\n')
   guard(text.length<=500000&&text.split('\n').length<=15000)
   if(!text.trim())return notify('No readable text found. Scanned or image-only files need OCR.')
   if(!discard())return
   if(!draftSnapshot)draftSnapshot={text:input.value,sample,mode,theme,index,delimiter:settings[1].delimiter}
   importedFile=file.name;original=text;sample=false;input.value=text
   settings[1].delimiter=result.delimiter||'auto'
   bar.hidden=false;$('#imported span').textContent=file.name;bar.title=file.name+' · Edits are in memory only'
   switchMode(result.mode)
   notify((result.note||'Text imported · Layouts may change')+' · Choose an output above')
  }catch(e){if(current===job)notify(e instanceof RangeError?e.message:'Could not read this file. Check its format and remove any password protection.')}
 }
 $('#officeOpen').title='DOCX, XLSX, PPTX, PDF, OpenDocument, TXT, MD, CSV, TSV · 20 MB max'
 $('#officeOpen').onclick=()=>pick.click()
 pick.onchange=()=>{const file=pick.files[0];pick.value='';load(file)}
 document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();zone.hidden=false}})
 document.addEventListener('dragleave',e=>{if(!e.relatedTarget)zone.hidden=true})
 document.addEventListener('drop',e=>{zone.hidden=true;if(!e.dataTransfer.files.length)return;e.preventDefault();if($('dialog[open]'))return;if(e.dataTransfer.files.length!==1)return notify('Drop one file at a time');load(e.dataTransfer.files[0])})
})()
