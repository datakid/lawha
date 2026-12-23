const check=(ok,message='File exceeds the processing limits. Split it into smaller files.')=>{if(!ok)throw new RangeError(message)}
const nodes=(el,name)=>Array.from(el.getElementsByTagNameNS('*',name))
const attr=(el,key)=>Array.from(el?.attributes||[]).find(a=>a.localName===key)?.value
const quote=s=>/[\t\r\n"]|^\s|\s$/.test(s)?'"'+s.replaceAll('"','""')+'"':s
const relative=(root,path)=>new URL(path,'https://local.invalid/'+root+'/').pathname.slice(1)
const progress=label=>postMessage({label})
function odText(el){
 if(el.nodeType===3)return el.data
 if(el.localName==='line-break')return '\n'
 if(el.localName==='tab')return '\t'
 if(el.localName==='s')return ' '.repeat(Math.min(1000,Number(attr(el,'c'))||1))
 return Array.from(el.childNodes||[],odText).join('')
}
function wordParagraph(p){
 const style=attr(nodes(p,'pStyle')[0],'val')||''
 const prefix=/^(title|heading ?1)$/i.test(style)?'# ':/heading/i.test(style)?'## ':nodes(p,'numPr').length?'- ':''
 let text='',bold=false
 for(const n of nodes(p,'*')){
  let ancestor=n.parentNode
  while(ancestor&&ancestor.localName!=='p'&&ancestor.localName!=='del')ancestor=ancestor.parentNode
  if(ancestor!==p)continue
  if(n.localName==='t'){
   const b=nodes(n.parentNode,'b')[0],next=!!b&&!['0','false','off'].includes(attr(b,'val'))
   if(next!==bold)text+='**'
   bold=next;text+=n.textContent
  }
  if(['tab','br','cr'].includes(n.localName)){
   if(bold){text+='**';bold=false}
   text+=n.localName==='tab'?'\t':attr(n,'type')==='page'?'\f':'\n'
  }
 }
 if(bold)text+='**'
 return text.trim()?prefix+text.trim():''
}
function slideLines(doc){
 const value=p=>nodes(p,'*').map(n=>n.localName==='t'?n.textContent:n.localName==='br'?'\n':'').join('').trim()
 const heads=[],lines=[]
 for(const el of nodes(doc,'*')){
  if(el.localName==='tr'){
   lines.push(nodes(el,'tc').map(cell=>quote(nodes(cell,'p').map(value).filter(Boolean).join(' '))).join('\t'));continue
  }
  if(el.localName!=='sp')continue
  const place=nodes(el,'ph')[0],type=attr(place,'type')||(place?'body':'')
  if(['sldNum','dt','ftr'].includes(type))continue
  const title=['title','ctrTitle'].includes(type)
  for(const p of nodes(el,'p')){
   const text=value(p);if(!text)continue
   if(title){heads.push(text.replace(/\s*\n\s*/g,' '));continue}
   const bullet=nodes(p,'buChar').length||nodes(p,'buAutoNum').length||['body','obj'].includes(type)&&!nodes(p,'buNone').length
   lines.push((bullet?'- ':'')+text)
  }
 }
 return [...(heads.length?[heads.join(' ')]:[]),...lines]
}
async function extract(file,kind){
 const buffer=await file.arrayBuffer()
 if(['txt','md','csv','tsv'].includes(kind)){
  check(buffer.byteLength<=2000000,'Text files must fit within 500,000 characters.')
  const bom=buffer.byteLength<2?0:new DataView(buffer).getUint16(0,true)
  let text
  try{text=new TextDecoder(bom===65534?'utf-16be':bom===65279?'utf-16le':'utf-8',{fatal:true}).decode(buffer)}catch{throw new RangeError('Save this file as UTF-8 and try again.')}
  check(!text.includes('\0'),'This does not look like a text file. Save as UTF-8 and try again.')
  const table=['csv','tsv'].includes(kind)
  return {text,mode:table?1:0,delimiter:kind==='tsv'?'tab':'auto',note:table?'Check the column boundaries in the preview. Change the delimiter in Page setup if needed.':'Headings, lists, bold markers and page breaks will be interpreted as formatting.'}
 }
 progress('Checking archive…')
 importScripts('lib/zip.js')
 const zip=await JSZip.loadAsync(buffer),items=Object.values(zip.files)
 check(items.length<=5000&&items.reduce((n,f)=>n+(f._data?.uncompressedSize||0),0)<=80000000,'Archive exceeds 5,000 entries or 80 MB expanded.')
 if(['xlsx','ods'].includes(kind)){
  progress('Reading worksheet values…');importScripts('lib/xlsx.js')
  const book=XLSX.read(buffer,{type:'array',cellHTML:false,cellFormula:false}),groups=[]
  let count=0
  book.SheetNames.forEach((name,i)=>{
   const sheet=book.Sheets[name]
   if(book.Workbook?.Sheets?.[i]?.Hidden||!sheet?.['!ref'])return
   const {s,e}=XLSX.utils.decode_range(sheet['!ref'])
   count+=(e.r-s.r+1)*(e.c-s.c+1)
   check(count<=100000&&e.c-s.c<256,'Reduce the workbook to 100,000 cells and 256 columns per sheet.')
   const table=XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:'',blankrows:false})
   if(table.length)groups.push({name,text:table.map(r=>r.map(v=>quote(String(v))).join('\t')).join('\n')})
  })
  return {mode:1,text:groups.map(g=>(groups.length>1?quote(g.name)+'\n':'')+g.text).join('\n'),delimiter:'tab',note:`${groups.length} of ${book.SheetNames.length} sheets included${groups.length>1?' in a single table with sheet names as rows':''}. Saved display values only. Formulas are not recalculated; missing results may be blank.`}
 }
 const {DOMParser}=await import('./lib/xml.mjs')
 async function read(path){
  const entry=zip.file(path);check(entry,'Missing document data. Check the file type and remove password protection.')
  check(entry._data.uncompressedSize<=16000000,'A document component exceeds 16 MB.')
  const raw=await entry.async('string')
  if(/<!DOCTYPE/i.test(raw))throw Error()
  let bad=false
  const doc=new DOMParser({onError:()=>bad=true}).parseFromString(raw,'application/xml')
  if(bad||!doc?.documentElement)throw Error()
  return doc
 }
 progress('Extracting paragraphs…')
 const parts=[],slides=['pptx','odp'].includes(kind)
 let total=0
 if(kind==='pptx'){
  const deck=await read('ppt/presentation.xml'),rels=await read('ppt/_rels/presentation.xml.rels')
  const paths=new Map(nodes(rels,'Relationship').map(r=>[attr(r,'Id'),attr(r,'Target')]))
  const list=nodes(deck,'sldId');total=list.length
  for(const [i,slide] of list.entries()){
   progress(`Reading slide ${i+1} of ${total}`)
   const key=Array.from(slide.attributes).find(a=>a.localName==='id'&&a.namespaceURI)?.value
   const doc=await read(relative('ppt',paths.get(key)))
   if(['0','false'].includes(attr(doc.documentElement,'show')))continue
   const lines=slideLines(doc)
   if(lines.length)parts.push(lines.join('\n'))
  }
 }else if(kind==='odt'||kind==='odp'){
  const doc=await read('content.xml'),sections=slides?nodes(doc,'page'):[doc];total=sections.length
  for(const section of sections){
   if(slides&&attr(section,'visibility')==='hidden')continue
   const lines=nodes(section,'*').filter(n=>['p','h'].includes(n.localName)).map(p=>(p.localName==='h'?'## ':'')+odText(p).trim()).filter(Boolean)
   if(slides&&!lines.length)lines.push(...nodes(section,'desc').map(el=>el.textContent.trim()).filter(Boolean))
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
  const lines=extras.header.slice(),seen=new Set()
  for(const p of nodes(doc,'p')){
   let row=p.parentNode
   while(row&&row.localName!=='tr')row=row.parentNode
   if(row){
    if(seen.has(row))continue
    seen.add(row);lines.push(nodes(row,'tc').map(cell=>quote(nodes(cell,'p').map(wordParagraph).join(' '))).join('\t'));continue
   }
   if(nodes(p,'pageBreakBefore').length)lines.push('\f')
   const text=wordParagraph(p);if(text)lines.push(text)
  }
  parts.push(...lines.concat(extras.footer).join('\n').split('\f').map(s=>s.trim()).filter(Boolean))
 }
 return {mode:slides?2:0,text:parts.join('\n\n---\n\n'),note:(slides?`${parts.length} of ${total} slides yielded text. `:'')+'Text will reflow. Images, charts and original positioning are not imported.'}
}
self.onmessage=async({data:{file,kind}})=>{
 try{postMessage({result:await extract(file,kind)})}
 catch(e){postMessage({error:e instanceof RangeError?e.message:'Cannot read this file. Check the format, repair damaged files or remove password protection.'})}
}
