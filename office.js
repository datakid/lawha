(()=>{
 const pick=$('#pick'),zone=$('#dropzone'),bar=$('#imported'),review=$('#review'),accept=$('#acceptImport'),cancel=$('#cancelImport'),report=$('#report'),meter=$('#progress')
 let active,original='',source
 const keep=$('#keepImport')
 function install(item,list){
  if(!discard())return false
  if(!draftSnapshot)draftSnapshot={text:input.value,sample,mode,theme,index,delimiter:settings[1].delimiter}
  source=item;importedFile=item.file.name;sample=false;original=input.value=item.text;settings[1].delimiter=item.result.delimiter||'auto'
  bar.hidden=false;$('#imported span').textContent=(item.result.partial?'Partial · ':'')+importedFile;bar.title=item.result.note||''
  pageState(list,item.supported,!!item.text)
  if(list){item.list=list;index=0;fixedTarget(item.kind==='pptx'?'HTML':item.kind==='docx'?'PDF':'PPTX')}
  else switchMode(item.result.mode)
  return true
 }
 async function preserve(job,item,existing=false){
  keep.hidden=accept.hidden=$('#excerpt').hidden=true;meter.hidden=false;meter.removeAttribute('value');cancel.textContent='Cancel'
  $('#reviewTitle').textContent='Keeping the layout';report.textContent='Rendering the original file on this device…'
  try{
   const list=item.list||await capturePages(item.file,item.kind,job,(i,total)=>{
    if(active!==job)throw new Error()
    meter.max=total;meter.value=i-1;report.textContent=`Rendering page ${i} of ${total}…`
   })
   if(active!==job)return
   if(existing){item.list=list;item.result.mode=mode;pageState(list,true,!!item.text);index=0;fixedTarget(item.kind==='pptx'?'HTML':'PPTX')}
   else install(item,list)
   stop()
  }catch(e){
   if(active!==job)return
   $('#reviewTitle').textContent='Could not keep the layout';cancel.textContent='Close';meter.hidden=true
   report.textContent=e instanceof RangeError?e.message:'Could not render this file. Try a PDF copy or import the available text.'
   accept.hidden=existing||!item.text
  }
 }
 $('#preserve').onclick=()=>{
  if(fixedPages||active||exporting)return
  $('#filename').textContent=source.file.name;review.showModal();preserve(active={},source,true)
 }
 $('#reflow').onclick=()=>{
  if(!fixedPages||exporting)return
  if(layoutEdited()&&input.value===original)input.value=layoutText(fixedPages)
  pageState(null,true,true);switchMode(source.result.mode)
 }
 const discard=()=>!importedFile||input.value===original&&!source?.list?.some(c=>c.edited)||confirm('Discard edits to this imported file? Download first to keep them.')
 function stop(){
  const job=active;active=null;keep.onclick=null
  job?.abort?.();job?.worker?.terminate()
  review.close()
 }
 cancel.onclick=stop
 review.oncancel=e=>{e.preventDefault();stop()}
 $('#restore').onclick=()=>{
  if(!discard())return
  source=null;pageState(null,false,true)
  const d=draftSnapshot
  importedFile='';bar.hidden=true;draftSnapshot=null;original=''
  input.value=d.text;sample=d.sample;theme=d.theme;settings[1].delimiter=d.delimiter
  switchMode(d.mode);show(d.index)
 }
 function run(job,file,kind){
  return new Promise((resolve,reject)=>{
   const worker=job.worker=new Worker('convert.js')
   job.abort=()=>reject(new DOMException('Cancelled','AbortError'))
   worker.onerror=()=>reject(new RangeError('The converter stopped. Reload or try a smaller file.'))
   worker.onmessage=({data})=>{
    if(data.label)report.textContent=data.label
    else if(data.error)reject(new RangeError(data.error))
    else resolve(data.result)
   }
   worker.postMessage({file,kind})
  })
 }
 function ranges(list){
  const out=[]
  for(let i=0;i<list.length;i++){
   const first=list[i];while(list[i+1]===list[i]+1)i++
   out.push(first===list[i]?first:first+'–'+list[i])
  }
  return out.join(', ')
 }
 async function pdfText(job,file){
  const pdf=await import('./lib/reader.mjs')
  const data=await file.arrayBuffer()
  if(active!==job)return
  const worker=job.worker=new Worker('lib/pdf.worker.min.mjs',{type:'module'})
  const port=new pdf.PDFWorker({port:worker})
  const task=pdf.getDocument({data,worker:port,isEvalSupported:false,useSystemFonts:true,stopAtErrors:true})
  job.abort=()=>task.destroy().catch(()=>{})
  try{
   const doc=await task.promise,parts=[],empty=[],sparse=[],failed=[],suspect=[]
   if(doc.numPages>500)throw new RangeError('Split this PDF into files of up to 500 pages.')
   meter.max=doc.numPages
   let length=0
   for(let i=1;i<=doc.numPages;i++){
    if(active!==job)return
    report.textContent=`Checking text on page ${i} of ${doc.numPages}…`;meter.value=i-1
    let page,text='',last=null
    try{
     page=await doc.getPage(i)
     const reader=page.streamTextContent().getReader()
     while(true){
      const {value,done}=await reader.read();if(done)break
      for(const item of value.items){
       if(typeof item.str!=='string')continue
       const s=item.str.replace(/[\u0000-\u0008\u000b-\u001f]/g,'').replace(/[ﬀ-ﬆ]/g,c=>c.normalize('NFKC'))
       if(last&&s&&!text.endsWith('\n')){
        const [, , , ,x,y]=item.transform,[a,b,,,u,v]=last.transform,k=Math.hypot(a,b)||1
        const rise=Math.abs((x-u)*b-(y-v)*a)/k,advance=((x-u)*a+(y-v)*b)/k
        const gap=advance<0?-advance-item.width:advance-last.width,h=Math.max(item.height,last.height,3)
        if(rise>Math.max(3,h*.6))text+='\n'
        else if(gap>h*.16&&!/\s$/.test(text)&&!/^\s/.test(s))text+=gap>h*2?'\t':' '
       }
       text+=s;if(item.hasEOL&&!text.endsWith('\n'))text+='\n'
       if(s)last=item
       if(length+text.length>500000)throw new RangeError('The PDF contains over 500,000 characters. Split it first.')
      }
     }
    }catch(e){if(e instanceof RangeError)throw e;failed.push(i);continue}finally{page?.cleanup()}
    text=text.trim();length+=text.length
    if(!text){empty.push(i);continue}
    if(text.replace(/\s/g,'').length<35)sparse.push(i)
    if(/[\ufffd\ue000-\uf8ff]/.test(text))suspect.push(i)
    parts.push(text)
   }
   if(!parts.length)throw new RangeError(failed.length?'No text recovered. Pages that could not be read: '+ranges(failed)+'. Try repairing or re-exporting this PDF.':`No extractable text on any of ${doc.numPages} pages. This may be a scan, a blank PDF or text drawn as shapes. Run OCR to create a searchable PDF, then import it again. Lawha does not perform OCR.`)
   const notes=[`Text found on ${parts.length} of ${doc.numPages} pages.`]
   if(empty.length)notes.push('Skipped (no text): '+ranges(empty)+'. These may be scans, drawings or blank pages.')
   if(failed.length)notes.push('Skipped (read error): '+ranges(failed)+'.')
   if(sparse.length)notes.push('Very little text: '+ranges(sparse)+'. Check for scans with only a page number or caption.')
   if(suspect.length)notes.push('Possible character mapping problems: '+ranges(suspect)+'.')
   notes.push('Text only. Images, tables and original layout are not preserved. Check column order and spelling. For missing text, run OCR first.')
   return {text:parts.join('\n\n---\n\n'),note:notes.join('\n\n'),partial:!!(empty.length+failed.length),mode:0}
  }finally{if(active===job)await task.destroy().catch(()=>{});port.destroy()}
 }
 async function load(file){
  if(!file||active||exporting)return
  const kind=file.name.split('.').pop().toLowerCase(),job=active={}
  $('#filename').textContent=file.name;$('#reviewTitle').textContent='Reading file'
  report.textContent='Checking file on this device…';meter.hidden=false;meter.removeAttribute('value')
  accept.hidden=$('#excerpt').hidden=$('#temporary').hidden=true;cancel.textContent='Cancel'
  keep.hidden=true;review.showModal();review.scrollTop=0
  const supported=['html','htm','pdf','pptx','docx','png','jpg','jpeg','webp'].includes(kind)
  const item={file,kind,supported,text:'',result:{mode:2}}
  keep.onclick=()=>preserve(job,item)
  try{
   if(!pick.accept.split(',').includes('.'+kind))throw new RangeError('Choose HTML, an image, DOCX, PPTX, XLSX, PDF, ODT, ODS, ODP, TXT, MD, CSV or TSV.')
   if(!file.size||file.size>52428800)throw new RangeError('Choose a non-empty file up to 50 MiB.')
   if(['png','jpg','jpeg','webp'].includes(kind)){
    $('#reviewTitle').textContent='Review image';report.textContent='The image becomes one page. Text inside pictures is not recognised.';keep.hidden=false;return
   }
   const result=await (/^html?$/.test(kind)?htmlText(job,file):kind==='pdf'?pdfText(job,file):run(job,file,kind))
   if(active!==job)return
   const text=result.text.replace(/\r\n?/g,'\n')
   if(text.length>500000||text.split('\n').length>15000)throw new RangeError('Split the source into parts of up to 500,000 characters and 15,000 lines.')
   if(!text.trim())throw new RangeError('No readable text found. Image-only files need OCR before import.')
   $('#reviewTitle').textContent=result.partial?'Partial PDF import':'Review import'
   report.textContent=result.note
   $('#excerpt').textContent=text.slice(0,600)+(text.length>600?'…':'')
   accept.hidden=$('#excerpt').hidden=$('#temporary').hidden=false
   accept.firstChild.textContent=result.partial?'Available text only':result.mode===1?'Table only':'Text only'
   item.text=text;item.result=result;keep.hidden=!supported
   job.commit=()=>{if(install(item,null))stop()}
  }catch(e){
   if(active!==job)return
   cancel.textContent='Close';$('#reviewTitle').textContent='Could not import'
   report.textContent=e.name==='PasswordException'?'This PDF is password protected. Open an unlocked copy to import its text.':e instanceof RangeError?e.message:'Could not read this file. Check its format or try a repaired copy in a current browser.'
   if(supported&&file.size&&file.size<=52428800&&e.name!=='PasswordException'){
    keep.hidden=false;$('#reviewTitle').textContent='Text unavailable';report.textContent+='\n\nYou can still keep the layout.'
   }
  }finally{job.worker?.terminate();job.abort=null;if(job===active)meter.hidden=true}
 }
 accept.onclick=()=>active?.commit?.()
 $('#officeOpen').title='HTML, PNG, JPEG, WebP, DOCX, XLSX, PPTX, PDF, OpenDocument, TXT, MD, CSV, TSV · 50 MiB max'
 $('#officeOpen').onclick=()=>pick.click()
 pick.onchange=()=>{const file=pick.files[0];pick.value='';load(file)}
 document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();if(zone.hidden&&!$('dialog[open]'))$('#dropzone canvas').getContext('2d').drawImage(slideCanvas(0,true),0,0);zone.hidden=!!$('dialog[open]')}})
 document.addEventListener('dragleave',e=>{if(!e.relatedTarget)zone.hidden=true})
 document.addEventListener('drop',e=>{zone.hidden=true;if(!e.dataTransfer.files.length)return;e.preventDefault();if($('dialog[open]'))return;if(e.dataTransfer.files.length!==1)return notify('Drop one file at a time');load(e.dataTransfer.files[0])})
 Promise.all(['16px Arimo','bold 16px Arimo','16px Tinos','bold 16px Tinos'].map(font=>document.fonts.load(font))).then(()=>{render();if(dialogBox.open)proof()}).catch(()=>notify('Preview fonts unavailable. Using system fonts.'))
})()
