let fixedPages=null
function addOutput(label,action){
 const button=document.createElement('button')
 button.textContent=label;button.onclick=action;$('#files').append(button)
}
function fixedTarget(format){
 if(format==='XLSX')return notify('Choose Text only to make a spreadsheet.')
 $('#target').value=format
 mode=format==='DOCX'?0:format==='PDF'?3:2
 all('nav button').forEach((b,i)=>{const on=['DOCX','','PPTX','PDF'][i]===format;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)})
 $('#extension').textContent=format==='PNG'?'ZIP':format
 $('#save').title='Download '+format
 $('#files').replaceChildren()
 for(const option of $('#target').options)addOutput(option.textContent,()=>{fixedTarget(option.value);pageDownload(option.value)})
 render();$('#count').textContent=pages.length+' fixed page'+(pages.length===1?'':'s')
}
$('#target').onchange=e=>fixedTarget(e.target.value)
function pageState(list,available,editable){
 fixedPages=list;panelPage=null;activeBox=null;document.body.classList.toggle('fixed',!!list)
 $('#workflow').hidden=!available
 $('#reflow').disabled=!editable
 $('#reflow').setAttribute('aria-pressed',!list)
 $('#preserve').setAttribute('aria-pressed',!!list)
 $('#fixedInfo').hidden=!list
 $('.source h2').lastChild.textContent=list?'Source file':'Source text'
}
function pageCanvas(w,h){
 const canvas=document.createElement('canvas')
 canvas.width=Math.ceil(w);canvas.height=Math.ceil(h)
 if(!canvas.width||!canvas.height||canvas.width*canvas.height>10000000)throw new RangeError('Page dimensions are not supported.')
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h)
 return canvas
}
async function inFrame(job,work){
 const frame=document.createElement('iframe')
 frame.style.cssText='position:fixed;left:-20000px;top:0;width:1280px;height:720px;border:none;pointer-events:none';frame.inert=true
 frame.src='frame.html'
 try{
  await new Promise((resolve,reject)=>{frame.onload=resolve;frame.onerror=reject;job.abort=()=>reject(new Error());document.body.append(frame)})
  job.abort=()=>frame.remove()
  return await work(frame.contentWindow,frame.contentDocument)
 }finally{frame.remove();job.abort=null}
}
async function htmlSource(file,win,d){
 const raw=await file.text(),safe=win.DOMPurify.sanitize(raw,{WHOLE_DOCUMENT:true,RETURN_DOM:true,FORBID_TAGS:['link','meta','base','iframe','form','object','embed','audio','video','source','input','button'],FORBID_ATTR:['srcset','autofocus','target','action','ping']})
 for(const style of safe.querySelectorAll('head style'))d.head.append(style.cloneNode(true))
 const body=safe.querySelector('body')||safe
 for(const attr of ['style','dir','class','id'])if(body.hasAttribute(attr))d.body.setAttribute(attr,body.getAttribute(attr))
 d.body.replaceChildren(...Array.from(body.childNodes))
 for(const img of d.images){img.loading='eager';if(!/^data:image\//i.test(img.getAttribute('src')||''))img.removeAttribute('src')}
 const stop=d.createElement('style');stop.textContent='*{animation:none!important;transition:none!important}';d.head.append(stop)
 const container=d.querySelector('main')||d.body
 const explicit=d.querySelector('[data-page],.slide,.page')?'[data-page],.slide,.page':container.children.length&&Array.from(container.children).every(el=>el.matches('section,style'))?'main>section,body>section':'.slides>section'
 const nodes=Array.from(d.querySelectorAll(explicit)).filter(el=>!el.parentElement.closest(explicit))
 for(const node of nodes){if(!node.offsetWidth||!node.offsetHeight)node.style.setProperty('display','block','important')}
 return nodes.length?nodes:[d.body]
}
async function htmlText(job,file){
 return inFrame(job,async(win,d)=>{
  const nodes=await htmlSource(file,win,d),table=d.querySelector('table')
  if(table&&d.querySelectorAll('table').length===1&&!d.querySelector('p,h1,h2,h3,.slide'))return {text:Array.from(table.rows,row=>Array.from(row.cells,c=>c.innerText.trim().replace(/\s+/g,' ')).join('\t')).join('\n'),mode:1,delimiter:'tab',note:'Table values only. Preserve pages for a visual copy.'}
  const text=nodes.map(el=>Array.from(el.querySelectorAll(':scope > svg:only-child text'),t=>t.textContent).join('\n')||el.innerText.trim()||el.querySelector('img')?.alt||'').filter(Boolean).join('\n\n---\n\n')
  return {text,mode:nodes.length>1?2:0,note:'Static HTML text. Preserve pages for styling and embedded images. Scripts and external resources are excluded.'}
 })
}
async function deckOrder(zip,xml){
 const read=async path=>new DOMParser().parseFromString(await zip.file(path).async('string'),'application/xml')
 const rels=await read('ppt/_rels/presentation.xml.rels')
 const paths=new Map(Array.from(rels.getElementsByTagNameNS('*','Relationship'),el=>[el.getAttribute('Id'),el.getAttribute('Target')]))
 return Array.from(xml.getElementsByTagNameNS('*','sldId'),el=>paths.get(el.getAttribute('r:id'))?.split('/').pop())
}
async function pictureDeck(zip,order,xml){
 const size=xml.getElementsByTagNameNS('*','sldSz')[0],width=Number(size?.getAttribute('cx')),height=Number(size?.getAttribute('cy'))
 if(!width||!height)return null
 const items=[]
 for(const name of order){
  if(!/^slide\d+\.xml$/.test(name))return null
  const slide=new DOMParser().parseFromString(await zip.file('ppt/slides/'+name).async('string'),'application/xml')
  const find=tag=>slide.getElementsByTagNameNS('*',tag)[0]
  if(slide.getElementsByTagNameNS('*','pic').length!==1||find('sp')||find('graphicFrame')||find('grpSp')||find('srcRect')||find('xfrm')?.attributes.length)return null
  const box=find('pic').getElementsByTagNameNS('*','ext')[0],offset=find('pic').getElementsByTagNameNS('*','off')[0]
  if(!box||!offset||Math.abs(Number(box.getAttribute('cx'))-width)>5||Math.abs(Number(box.getAttribute('cy'))-height)>5||+offset.getAttribute('x')||+offset.getAttribute('y'))return null
  const id=find('blip')?.getAttribute('r:embed'),rels=new DOMParser().parseFromString(await zip.file('ppt/slides/_rels/'+name+'.rels').async('string'),'application/xml')
  const path=Array.from(rels.getElementsByTagNameNS('*','Relationship')).find(el=>el.getAttribute('Id')===id)?.getAttribute('Target')
  if(!/^\.\.\/media\/[^/]+\.(png|jpe?g)$/i.test(path))return null
  items.push({file:zip.file('ppt/'+path.slice(3)),label:find('pic').getElementsByTagNameNS('*','cNvPr')[0]?.getAttribute('descr')||''})
 }
 return {items,width:width/12700,height:height/12700}
}
async function capturePages(file,kind,job,progress){
 const output=[];let pixels=0
 const check=(i,total)=>{
  if(total>120||!total)throw new RangeError('Use a file with 1–120 pages.')
  progress(i,total)
 }
 const push=(canvas,width,height,text='')=>{
  pixels+=canvas.width*canvas.height
  if(pixels>56000000)throw new RangeError('These pages exceed the visual memory limit. Split the file and try again.')
  canvas.points=[width,height];canvas.label=text;output.push(canvas)
 }
 if(kind==='pdf'){
  const pdf=await import('./lib/reader.mjs');pdf.GlobalWorkerOptions.workerSrc=new URL('lib/pdf.worker.min.mjs',document.baseURI).href
  let allow=()=>true,size=null
  class PageSurfaces{
   create(w,h){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
    const context=canvas.getContext('2d',{willReadFrequently:true})
    watchText(context,(...glyph)=>canvas.width!==size?.width||canvas.height!==size?.height||allow(...glyph))
    return {canvas,context}
   }
   reset(item,w,h){item.canvas.width=w;item.canvas.height=h}
   destroy(item){item.canvas.width=item.canvas.height=0;item.canvas=item.context=null}
  }
  const task=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true,CanvasFactory:PageSurfaces})
  job.abort=()=>task.destroy().catch(()=>{})
  try{
   const doc=await task.promise
   for(let i=1;i<=doc.numPages;i++){
    check(i,doc.numPages)
    const p=await doc.getPage(i),v=p.getViewport({scale:1}),scale=Math.min(2.5,2000/Math.max(v.width,v.height),Math.sqrt(38000000/doc.numPages/v.width/v.height)),viewport=p.getViewport({scale}),c=pageCanvas(viewport.width,viewport.height)
    const paint=async canvas=>{
     const ctx=canvas.getContext('2d');size=canvas;watchText(ctx,(...glyph)=>allow(...glyph))
     await p.render({canvasContext:ctx,viewport}).promise
     delete ctx.fillText;delete ctx.strokeText
    }
    const glyphs=[];allow=(x,y,color)=>{glyphs.push({x,y,color});return true}
    await paint(c)
    const data=await p.getTextContent().catch(()=>null)
    if(data){
     const found=pdfBoxes(p,data,viewport,pdf.Util.transform,glyphs,scale)
     if(found.boxes.length){
      const base=pageCanvas(viewport.width,viewport.height)
      allow=(x,y)=>!found.claimed.has(glyphKey(x,y));await paint(base)
      c.base=base;c.boxes=found.boxes
     }
    }
    push(c,v.width,v.height,data?.items.map(item=>item.str).join(' ')||'');p.cleanup()
   }
  }finally{await task.destroy().catch(()=>{})}
 }else if(['png','jpeg','jpg','webp'].includes(kind)){
  check(1,1);const img=await createImageBitmap(file),k=Math.min(1,2600/Math.max(img.width,img.height)),c=pageCanvas(img.width*k,img.height*k)
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();push(c,c.width*.75,c.height*.75)
 }else{
  const html=/^html?$/.test(kind)
  let data,expected,order
  if(!html){
   data=await file.arrayBuffer();const zip=await JSZip.loadAsync(data),entries=Object.values(zip.files)
   if(entries.length>5000||entries.reduce((sum,f)=>sum+(f._data?.uncompressedSize||0),0)>80000000||entries.some(f=>/\.xml$/i.test(f.name)&&f._data?.uncompressedSize>16000000))throw new RangeError('This Office archive is too large to render.')
   if(kind==='pptx'){
    const xml=new DOMParser().parseFromString(await zip.file('ppt/presentation.xml').async('string'),'application/xml')
    order=await deckOrder(zip,xml);expected=order.length;check(1,expected)
    const raw=await pictureDeck(zip,order,xml).catch(()=>null)
    if(raw){
     for(const [i,item] of raw.items.entries()){
      check(i+1,expected)
      const bitmap=await createImageBitmap(await item.file.async('blob')),c=pageCanvas(bitmap.width,bitmap.height)
      c.getContext('2d').drawImage(bitmap,0,0);bitmap.close();push(c,raw.width,raw.height,item.label)
     }
     return output
    }
    const manifest=new DOMParser().parseFromString(await zip.file('[Content_Types].xml').async('string'),'application/xml')
    const missing=Array.from(manifest.getElementsByTagNameNS('*','Override')).filter(el=>!zip.file(el.getAttribute('PartName').slice(1)))
    if(missing.length){
     missing.forEach(el=>el.remove());zip.file('[Content_Types].xml',new XMLSerializer().serializeToString(manifest))
     data=await zip.generateAsync({type:'arraybuffer'})
    }
   }
  }
  await inFrame(job,async(win,d)=>{
   let nodes,viewer
   if(html)nodes=await htmlSource(file,win,d)
   else if(kind==='docx'){
    await win.docx.renderAsync(new win.Uint8Array(data),d.body,d.head,{renderAltChunks:false,ignoreLastRenderedPageBreak:false,useBase64URL:true})
    nodes=Array.from(d.querySelectorAll('section.docx'))
   }else{
    viewer=win.pptxPreview.init(d.body,{width:1280,height:720,mode:'list'})
    const model=await viewer.preview(new win.Uint8Array(new Uint8Array(data)).buffer)
    nodes=Array.from(d.querySelectorAll('.pptx-preview-slide-wrapper'))
    const lookup=new Map(model.slides.map((slide,i)=>[slide.name?.split('/').pop(),nodes[i]]))
    if(order.every(name=>name&&lookup.has(name)))nodes=order.map(name=>lookup.get(name))
    if(nodes.length!==expected)throw new RangeError('The rendered slide count does not match the deck. Try exporting the source as PDF first.')
   }
   check(1,nodes.length)
   await Promise.all(Array.from(d.images,img=>img.decode().catch(()=>{})));await d.fonts.ready
   const boxes=nodes.map(el=>{
    const r=el.getBoundingClientRect(),body=el===d.body
    return {el,w:Math.ceil(body?Math.max(d.documentElement.scrollWidth,1280):r.width),h:Math.ceil(body?Math.max(d.documentElement.scrollHeight,720):r.height)}
   })
   const budget=Math.sqrt(38000000/boxes.reduce((s,b)=>s+b.w*b.h,0))
   for(const [i,{el,w,h}] of boxes.entries()){
    check(i+1,nodes.length)
    if(!w||!h)throw new RangeError('A page has no visible area. Use static HTML with visible sections.')
    const scale=Math.min(1.6,2400/Math.max(w,h),budget),img=el.firstElementChild
    let c
    if(img?.matches('img[data-lawha]')&&el.children.length===1&&img.naturalWidth){
     c=pageCanvas(img.naturalWidth,img.naturalHeight);c.getContext('2d').drawImage(img,0,0)
    }else{
     const shot=async()=>{
      const drawn=await win.html2canvas(el,{scale,width:w,height:h,logging:false,backgroundColor:'#fff',imageTimeout:4000,scrollX:0,scrollY:0})
      const copy=pageCanvas(drawn.width,drawn.height);copy.getContext('2d').drawImage(drawn,0,0);drawn.width=drawn.height=0
      return copy
     }
     const text=el.innerText.trim()||img?.alt||'',live=domText(el,win)
     c=await shot();c.label=text
     if(live.boxes.length){live.hide();c.base=await shot();c.boxes=live.boxes}
    }
    if(!c.width||!c.height)throw new RangeError('The page is too narrow or tall to preserve.')
    push(c,w*.75,h*.75,c.label||img?.alt||'')
   }
   viewer?.destroy()
  })
 }
 return output
}
function webFile(list){
 const parts=['<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lawha pages</title><style>body{margin:0;background:#272727}section{max-width:100%;margin:1rem auto;break-after:page}img{display:block;width:100%}@media print{body{background:white}section{margin:0}section:last-child{break-after:auto}@page{margin:0}}</style></head><body>']
 list.forEach((c,i)=>{
  const alt=(c.label||'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
  parts.push(`<section data-page="${i+1}" style="width:${c.points[0]/.75}px"><img data-lawha="page" alt="${alt}" src="`,c.toDataURL(),'" ></section>')
 })
 parts.push('</body></html>');return new Blob(parts,{type:'text/html;charset=utf-8'})
}
function editableWeb(){
 const view=document.createElement('div')
 preparePrint(pages.map((_,i)=>i),view)
 const parts=[`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lawha pages</title><style>body{margin:0;background:#272727}section{width:${paperW/1.5}px;max-width:100%;margin:1rem auto;background:white;break-after:page}svg{display:block;width:100%;height:auto}text{white-space:pre}@media print{section{margin:0}section:last-child{break-after:auto}@page{size:${paperW/2}pt ${paperH/2}pt;margin:0}}</style></head><body>`]
 Array.from(view.children).forEach((svg,i)=>parts.push(`<section data-page="${i+1}">`,svg.outerHTML,'</section>'))
 parts.push('</body></html>');return new Blob(parts,{type:'text/html;charset=utf-8'})
}
function cleanWeb(){
 const p=palettes[theme],inline=s=>inlineRuns(s).map(r=>r.bold?`<strong>${xml(r.text)}</strong>`:xml(r.text)).join('')
 let body='',title=importedFile.replace(/\.[^.]+$/,'')
 if(mode===1){
  const width=rows.reduce((n,r)=>Math.max(n,r.length),1)
  const line=(r,tag)=>`<tr>${Array.from({length:width},(_,j)=>`<${tag} dir="auto">${xml(r[j]||'').replaceAll('\n','<br>')}</${tag}>`).join('')}</tr>`
  const data=opt.header?rows.slice(1):rows
  body=`<div class="table"><table>${opt.header?`<thead>${line(rows[0],'th')}</thead>`:''}<tbody>${data.map(r=>line(r,'td')).join('')}</tbody></table></div>`
 }else body=sections().filter(Boolean).map((block,i)=>{
  let out='',list=''
  const close=()=>{if(list)out+=`</${list}>`;list=''}
  block.split('\n').map(s=>s.trim()).forEach((s,j)=>{
   if(!s)return
   const head=s.match(/^(#{1,6})\s+(.+)/),bullet=s.match(/^[-*•]\s+(.+)/),number=s.match(/^(\d+)[.)]\s+(.+)/)
   if(head||!j&&(mode===2||!i)&&!bullet){
    close();const text=head?head[2]:s,level=head&&head[1].length>1?Math.min(6,head[1].length):i||j?2:1
    title||=text.replaceAll('**','');out+=`<h${level} dir="auto">${inline(text)}</h${level}>`;return
   }
   const kind=bullet?'ul':number?'ol':''
   if(kind!==list){close();if(kind)out+=kind==='ol'?`<ol start="${number[1]}">`:'<ul>';list=kind}
   out+=kind?`<li dir="auto">${inline(bullet?bullet[1]:number[2])}</li>`:`<p dir="auto">${inline(s)}</p>`
  })
  close();return `<section>${out}</section>`
 }).join('\n')
 return new Blob([`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${xml(title||'Lawha')}</title><style>body{margin:0;background:${p[1]};color:${p[2]};font:18px/1.65 Arial,sans-serif}main{max-width:${mode===1?'72rem':'42rem'};margin:auto;padding:clamp(1.5rem,6vw,5rem) 1.25rem}section+section{margin-top:3.5rem}h1,h2,h3,h4,h5,h6{font-family:Georgia,serif;line-height:1.15;margin:1.6em 0 .5em}h1{font-size:clamp(2.2rem,7vw,3.6rem);margin-top:0}h2{font-size:1.8rem}section>:first-child{margin-top:0}p,ul,ol{margin:0 0 1em}li{margin:.35em 0}.table{overflow:auto}table{border-collapse:collapse;width:100%}th,td{padding:.6em .8em;text-align:start;border-bottom:1px solid ${p[4]}}</style></head><body><main>\n${body}\n</main></body></html>`],{type:'text/html;charset=utf-8'})
}
async function pageFile(list,f){
 const live=liveText&&list.some(c=>c.boxes?.length)
 if(live&&f!=='PNG')return {HTML:liveWeb,PPTX:liveDeck,PDF:livePdf,DOCX:liveWord}[f](list)
 list=list.map(c=>{const view=pageView(c,!!c.edited);if(view!==c){view.points=c.points;view.label=layoutText([c])}return view})
 if(f==='HTML')return webFile(list)
 if(f==='PNG'){
  const zip=new JSZip()
  for(const [i,c] of list.entries())zip.file(`page-${String(i+1).padStart(3,'0')}.png`,await new Promise(resolve=>c.toBlob(resolve)))
  return zip.generateAsync({type:'blob'})
 }
 if(f==='PDF'){
  let pdf
  for(const c of list){
   const [w,h]=c.points,orientation=w>h?'landscape':'portrait'
   if(pdf)pdf.addPage([w,h],orientation);else pdf=new jspdf.jsPDF({unit:'pt',format:[w,h],orientation,compress:true})
   pdf.addImage(c,'PNG',0,0,w,h,undefined,'FAST')
  }
  return pdf.output('blob')
 }
 const ratio=list[0].width/list[0].height,W=Math.min(13.33333,13.33333*ratio),H=W/ratio
 if(f==='DOCX')return imageWord(list,W,H)
 const deck=new PptxGenJS();deck.defineLayout({name:'Source',width:W,height:H});deck.layout='Source';deck.author='Lawha'
 for(const c of list){
  const scale=Math.min(W/c.width,H/c.height),w=c.width*scale,h=c.height*scale
  deck.addSlide().addImage({data:c.toDataURL(),x:(W-w)/2,y:(H-h)/2,w,h,altText:c.label||'Page'})
 }
 return deck.write({outputType:'blob'})
}
async function pageDownload(f,plain=false){
 if(exporting||!pages.length)return
 exporting=true;notify('Preparing '+f+'…')
 try{
  const vector=!fixedPages&&f==='HTML'
  if(vector&&!plain&&pages.length>120)throw new RangeError('Split your HTML export into parts of up to 120 pages.')
  const list=fixedPages||(vector?pages:pages.map((p,i)=>{
   if(pages.length*paperW*paperH>56000000)throw new RangeError('Split the file into smaller parts for image export.')
   const c=document.createElement('canvas');draw(c,i);c.points=[paperW/2,paperH/2];c.label=composition(i).lines.map(l=>l.t).join('\n');return c
  }))
  const blob=plain?cleanWeb():vector?editableWeb():await pageFile(list,f)
  if(!['HTML','PNG'].includes(f))await checkOutput(blob,f,list.length)
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(importedFile.replace(/\.[^.]+$/,'')||'Lawha')+'.'+(f==='PNG'?'zip':f.toLowerCase());document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);notify(f+' ready')
 }catch(e){notify(e instanceof RangeError?e.message:'Could not create '+f+'. Try a smaller file.')}finally{exporting=false}
}
async function imageWord(list,W,H){
 const z=new JSZip(),ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships',mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
 const relationships=items=>`<Relationships xmlns="${ns}package/2006/relationships">${items.map(([type,path],i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${type}" Target="${path}"/>`).join('')}</Relationships>`
 z.file('[Content_Types].xml',`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="${mime}.main+xml"/></Types>`)
 z.file('_rels/.rels',relationships([['officeDocument','word/document.xml']]))
 z.file('word/_rels/document.xml.rels',relationships(list.map((c,i)=>['image',`media/${i}.png`])))
 const body=list.map((c,i)=>{
  z.file(`word/media/${i}.png`,c.toDataURL().split(',')[1],{base64:true})
  const scale=Math.min(W/c.width,(H-.05)/c.height),size=`cx="${Math.floor(c.width*scale*914400)}" cy="${Math.floor(c.height*scale*914400)}"`
  return `<w:p><w:pPr>${i?'<w:pageBreakBefore/>':''}<w:spacing w:before="0" w:after="0"/><w:jc w:val="center"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr><w:r><w:rPr><w:sz w:val="2"/></w:rPr><w:drawing><wp:inline><wp:extent ${size}/><wp:docPr id="${i+1}" name="Page ${i+1}"/><a:graphic><a:graphicData uri="${ns}drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${i+1}" name="Page"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${i+1}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${size}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`
 }).join('')
 z.file('word/document.xml',`<w:document xmlns:w="${ns}wordprocessingml/2006/main" xmlns:wp="${ns}drawingml/2006/wordprocessingDrawing" xmlns:r="${rel}" xmlns:a="${ns}drawingml/2006/main" xmlns:pic="${ns}drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="${Math.round(W*1440)}" w:h="${Math.round(H*1440)}" w:orient="${W>H?'landscape':'portrait'}"/><w:pgMar w:top="0" w:bottom="0" w:left="0" w:right="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`)
 return z.generateAsync({type:'blob',mimeType:mime})
}
