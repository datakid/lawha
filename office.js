(() => {
 const modal=$('#office'), pick=$('#pick'), zone=$('#zone'), result=$('#result'), review=$('#review'), convert=$('#convert')
 const nodes=(root,name)=>Array.from(root.getElementsByTagNameNS('*',name))
 const attr=(el,key)=>Array.from(el?.attributes||[]).find(a=>a.localName===key)?.value
 const tooLarge='This file is too complex for local conversion. Try splitting it into smaller files.'
 let job=0
 async function extract(file,kind){
  const buffer=await file.arrayBuffer(), zip=await JSZip.loadAsync(buffer)
  const items=Object.values(zip.files)
  if(items.length>5000||items.reduce((n,f)=>n+(f._data?.uncompressedSize||0),0)>80000000)throw new RangeError(tooLarge)
  async function read(path){
   const doc=new DOMParser().parseFromString(await zip.file(path).async('string'),'application/xml')
   if(doc.querySelector('parsererror'))throw Error()
   return doc
  }
  const groups=[]
  if(kind==='xlsx'){
   const book=XLSX.read(buffer,{type:'array',cellHTML:false,cellFormula:false})
   let count=0
   book.SheetNames.forEach((name,i)=>{
    const sheet=book.Sheets[name]
    if(book.Workbook?.Sheets?.[i]?.Hidden||!sheet?.['!ref'])return
    const {s,e}=XLSX.utils.decode_range(sheet['!ref'])
    count+=(e.r-s.r+1)*(e.c-s.c+1)
    if(count>100000||e.c-s.c>255)throw new RangeError(tooLarge)
    const table=XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:'',blankrows:false}).map(row=>row.map(String))
    if(table.length)groups.push({name,table})
   })
  }else if(kind==='pptx'){
   const deck=await read('ppt/presentation.xml'),rels=await read('ppt/_rels/presentation.xml.rels')
   const paths=new Map(nodes(rels,'Relationship').map(r=>[attr(r,'Id'),attr(r,'Target')]))
   for(const slide of nodes(deck,'sldId')){
    const key=Array.from(slide.attributes).find(a=>a.localName==='id'&&a.namespaceURI)?.value
    const path=new URL(paths.get(key),'https://local.invalid/ppt/').pathname.slice(1)
    const doc=await read(path)
    if(attr(doc.documentElement,'show')==='0')continue
    const lines=nodes(doc,'p').map(p=>nodes(p,'*').map(n=>n.localName==='t'?n.textContent:n.localName==='br'?'\n':'').join('').trim()).filter(Boolean).map((text,i)=>({text,level:i?0:1}))
    if(lines.length)groups.push({lines})
   }
  }else{
   const doc=await read('word/document.xml')
   const extras={header:[],footer:[]}
   if(zip.file('word/_rels/document.xml.rels')){
    const rels=nodes(await read('word/_rels/document.xml.rels'),'Relationship')
    for(const type of ['header','footer']){
     for(const ref of nodes(doc,type+'Reference')){
      const rel=rels.find(r=>attr(r,'Id')===attr(ref,'id'))
      const path=new URL(attr(rel,'Target'),'https://local.invalid/word/').pathname.slice(1)
      if(!zip.file(path))continue
      for(const p of nodes(await read(path),'p')){
       const text=nodes(p,'t').map(t=>t.textContent).join('').trim()
       if(text&&!extras[type].some(line=>line.text===text))extras[type].push({text,level:0})
      }
     }
    }
   }
   let lines=extras.header.slice()
   function flush(){if(lines.length)groups.push({lines});lines=[]}
   for(const p of nodes(doc,'p')){
    if(nodes(p,'pageBreakBefore').length)flush()
    const style=attr(nodes(p,'pStyle')[0],'val')||''
    const level=/^(title|heading1)$/i.test(style)?1:/heading/i.test(style)?2:0
    let text=''
    for(const n of nodes(p,'*')){
     let ancestor=n.parentElement
     while(ancestor&&ancestor.localName!=='p')ancestor=ancestor.parentElement
     if(ancestor!==p)continue
     if(n.localName==='t')text+=n.textContent
     if(n.localName==='tab')text+='    '
     if(n.localName==='br')text+=attr(n,'type')==='page'?'\f':'\n'
    }
    text.split('\f').forEach((part,i)=>{
     if(i)flush()
     if(part.trim())lines.push({text:(nodes(p,'numPr').length?'• ':'')+part.trim(),level})
    })
   }
   lines.push(...extras.footer)
   flush()
  }
  return groups
 }
 function pdfFile(groups,kind,name){
  const slides=kind==='pptx',orientation=kind==='docx'?'portrait':'landscape',format=slides?[960,540]:'a4'
  const pdf=new jspdf.jsPDF({unit:'pt',orientation,format,compress:true,putOnlyUsedFonts:true})
  pdf.setProperties({title:name,creator:'Lawha'})
  const width=pdf.internal.pageSize.getWidth(),height=pdf.internal.pageSize.getHeight()
  groups.forEach(({lines,table,name},i)=>{
   if(i)pdf.addPage(format,orientation)
   if(table){
    pdf.setTextColor(28,35,43).setFont('helvetica','bold').setFontSize(16).text(name,36,40)
    const options={body:table,startY:55,margin:36,theme:'grid',styles:{fontSize:9,cellPadding:5,minCellWidth:50},horizontalPageBreak:true,didParseCell:cell=>{if(!cell.row.index){cell.cell.styles.fillColor=[241,237,230];cell.cell.styles.fontStyle='bold'}}}
    if(pdf.autoTable)pdf.autoTable(options);else window.autoTable(pdf,options)
    return
   }
   let y=44
   for(const {text,level} of lines){
    const size=slides?(level?30:18):level===1?20:level===2?15:11
    pdf.setFont('helvetica',level?'bold':'normal').setTextColor(29,32,36).setFontSize(size)
    for(const row of pdf.splitTextToSize(text,width-92)){
     if(y+size>height-40){pdf.addPage(format,orientation);y=44}
     pdf.text(row,46,y+size);y+=size*1.32
    }
    y+=slides?12:6
   }
  })
  pdf.save(name+'.pdf')
 }
 function printText(kind,name){
  const out=$('#printout'),copy=review.cloneNode(true),title=document.title
  copy.id='officePrint';out.replaceChildren(copy)
  printStyle.textContent=`@page{size:A4 ${kind==='docx'?'portrait':'landscape'};margin:14mm}`
  document.title=name
  window.addEventListener('afterprint',()=>{document.title=title;printStyle.textContent='';out.replaceChildren()},{once:true})
  window.print()
 }
 function reset(){job++;pick.value='';result.textContent='';review.hidden=true;review.replaceChildren();convert.disabled=true;convert.onclick=null;convert.textContent='Download PDF'}
 async function load(file){
  if(!file)return
  reset();const current=job,kind=file.name.split('.').pop().toLowerCase(),name=file.name.replace(/\.[^.]*$/,'')
  if(!['pptx','docx','xlsx'].includes(kind))return result.textContent='Choose a DOCX, PPTX or XLSX file.'
  if(file.size>20*1024*1024)return result.textContent='Choose a file smaller than 20 MB.'
  result.textContent='Reading '+file.name+'…'
  try{
   const groups=await extract(file,kind)
   if(job!==current)return
   if(!groups.length)return result.textContent='No readable text found. Scanned documents need OCR first.'
   const raw=JSON.stringify(groups)
   if(raw.length>3000000)throw new RangeError(tooLarge)
   const native=/[^\x20-\x7e\xa0-\xff•–—“”‘’…€]/.test(raw)
   const add=(parent,tag,text='')=>{const node=document.createElement(tag);node.textContent=text;parent.append(node);return node}
   for(const {lines,table,name} of groups){
    const group=add(review,'div');group.dir='auto'
    if(table){
     add(group,'h3',name)
     for(let start=0;start<table[0].length;start+=8){
      const el=add(group,'table')
      table.forEach((row,i)=>{const tr=add(el,'tr');row.slice(start,start+8).forEach(value=>add(tr,i?'td':'th',value))})
     }
    }else for(const {text,level} of lines)add(group,level?'h3':'p',text).dir='auto'
   }
   result.textContent=file.name+' · Text preview'+(native?' — Choose “Save as PDF” in Print to preserve multilingual text.':'')
   review.hidden=false;review.scrollTop=0;convert.disabled=false
   convert.textContent=native?'Print / Save as PDF':'Download PDF'
   convert.onclick=()=>{try{if(native)printText(kind,name);else pdfFile(groups,kind,name)}catch{result.textContent='Direct export failed. Choose Save as PDF in Print.';convert.textContent='Print / Save as PDF';convert.onclick=()=>printText(kind,name)}}
  }catch(e){if(current===job)result.textContent=e instanceof RangeError?tooLarge:'Could not read this file. Check that it is valid and not password protected.'}
 }
 $('#officeOpen').onclick=()=>modal.showModal()
 $('#officeClose').onclick=()=>modal.close()
 modal.onclose=reset
 pick.onchange=()=>load(pick.files[0]);zone.onclick=()=>pick.click()
 document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()})
 document.addEventListener('drop',e=>{if(!e.dataTransfer.files.length)return;e.preventDefault();if($('dialog[open]')&&!modal.open)return;if(!modal.open)modal.showModal();load(e.dataTransfer.files[0])})
})()
