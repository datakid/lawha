let liveText=true,panelPage=null,activeBox=null
const tints=new Map(),swatch=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
function readColor(css){
 if(!tints.has(css)){
  swatch.clearRect(0,0,1,1);swatch.fillStyle='#000';swatch.fillStyle=css;swatch.fillRect(0,0,1,1)
  const [r,g,b,a]=swatch.getImageData(0,0,1,1).data
  tints.set(css,{color:'#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join(''),alpha:a/255})
 }
 return tints.get(css)
}
function readFamily(chain){
 const first=chain.split(',')[0].replace(/["'\\;<>{}&]/g,'').trim()
 const mono=/mono|courier|consolas|menlo/i.test(chain),serif=!mono&&!/sans/i.test(first)&&/times|georgia|garamond|cambria|tinos|roman|palatino|playfair|merriweather|serif/i.test(first)
 const generic=!first||/^(serif|sans-serif|monospace|system-ui|ui-.*|-apple-system|BlinkMacSystemFont|Helvetica|Arimo|Tinos|inherit)$/i.test(first)
 return {family:generic?(mono?'Courier New':serif?'Times New Roman':'Arial'):first,serif,mono}
}
const fontStack=r=>`"${r.family}", ${r.mono?'monospace':r.serif?'Tinos, serif':'Arimo, sans-serif'}`
const runFont=(r,s=r.s)=>`${r.italic?'italic ':''}${r.bold?'bold ':''}${s}px ${fontStack(r)}`
function fontShape(ctx,font){
 ctx.font=font
 const m=ctx.measureText('Hg')
 return {asc:(m.fontBoundingBoxAscent||90)/100,desc:(m.fontBoundingBoxDescent||22)/100}
}
const lineText=line=>line.runs.map(r=>r.t).join('')
const boxText=box=>box.value??box.lines.map(lineText).join('\n')
function lineWidth(line){return line.runs.reduce((sum,r)=>{measure.font=runFont(r,r.s*8);return sum+measure.measureText(r.t).width/8},0)}
function assemble(frags,k,pageWidth){
 const lines=[]
 for(const f of frags){
  const last=lines.at(-1),size=Math.max(f.s,last?.s||0),away=last?Math.max(f.l-last.r,last.l-f.r):0
  if(!last||f.block!==last.block||Math.abs(f.b-last.b)>size*.35||away>size*1.5){
   lines.push({...f,runs:[{...f.style,t:f.t,s:f.s*k}]});continue
  }
  const run=last.runs.at(-1)
  if(!f.block&&run.t.endsWith(f.t)&&f.r-last.r<size*.1&&f.l>=last.l-1&&away<-(f.r-f.l)*.8)continue
  if((f.gap||!f.block&&away>size*.16)&&!/\s$/.test(run.t))run.t+=' '
  if(run.key===f.style.key&&Math.abs(run.s-f.s*k)<.2)run.t+=f.t
  else last.runs.push({...f.style,t:f.t,s:f.s*k})
  last.l=Math.min(last.l,f.l);last.r=Math.max(last.r,f.r)
  if(f.s>last.s)Object.assign(last,{s:f.s,b:f.b,asc:f.asc,desc:f.desc})
 }
 const boxes=[]
 for(const line of lines){
  const box=boxes.at(-1),prev=box?.raw.at(-1),step=prev?line.b-prev.b:0,s=line.s
  let join=box&&line.block===prev.block&&line.rtl===prev.rtl&&Math.abs(s-prev.s)<s*.06&&step>s*.8&&step<s*(line.block?3:2.1)&&(!box.step||Math.abs(step-box.step)<s*.12)
  if(join&&!line.block){
   const off={left:Math.abs(line.l-prev.l),right:Math.abs(line.r-prev.r),center:Math.abs(line.l+line.r-prev.l-prev.r)/2}
   const align=box.align||Object.keys(off).find(key=>off[key]<s*.4)
   if(!align||off[align]>=s*.4)join=false
   else box.align=align
  }
  if(join){box.raw.push(line);box.step||=step}
  else boxes.push({raw:[line],align:line.align,step:0})
 }
 return boxes.map(({raw,align,step})=>{
  const first=raw[0],l=Math.min(...raw.map(v=>v.l)),r=Math.max(...raw.map(v=>v.r))
  align||=first.rtl?'right':'left'
  const x=l*k,w=(r-l)*k
  const edge=first.edges
  let room=w
  if(edge)room=align==='left'?edge[1]*k-x:align==='right'?x+w-edge[0]*k:(edge[1]-edge[0])*k
  else if(raw.length===1)room=align==='right'?x+w-12:align==='center'?2*Math.min(x+w/2,pageWidth-x-w/2):pageWidth-x-18
  const lines=raw.map(v=>({x:v.l*k,w:(v.r-v.l)*k,runs:v.runs}))
  return {x,w,b:first.b*k,s:first.s*k,lh:(step||first.s*Math.max(1.15,first.asc+first.desc))*k,asc:first.asc,desc:first.desc,align,rtl:!!first.rtl,room:Math.max(room,w)+.5,lines,from:lines}
 })
}
function domText(el,win){
 const d=win.document,body=el===d.body,root=body?{left:-win.scrollX,top:-win.scrollY}:el.getBoundingClientRect()
 const ctx=d.createElement('canvas').getContext('2d'),known=new Map(),frags=[],used=[]
 function inspect(parent){
  if(parent.closest('svg,style,script,canvas,noscript,template,title'))return null
  const cs=win.getComputedStyle(parent)
  if(cs.visibility!=='visible'||cs.display==='none')return null
  let matrix=new win.DOMMatrix(),alpha=1,under=false,clips=[],block=null
  for(let n=parent;n;n=n.parentElement){
   const v=win.getComputedStyle(n)
   if(!block&&!['inline','contents'].includes(v.display))block=n
   if(v.transform!=='none')matrix=new win.DOMMatrix(v.transform).multiply(matrix)
   alpha*=Number(v.opacity);under||=v.textDecorationLine.includes('underline')
   if(v.writingMode!=='horizontal-tb'||v.filter!=='none'||[v.backgroundClip,v.webkitBackgroundClip].includes('text'))return null
   if(v.overflowX!=='visible'&&n!==d.body)clips.push(n.getBoundingClientRect())
   if(n===el)break
  }
  if(Math.abs(matrix.b)>.02||Math.abs(matrix.c)>.02||matrix.a<=0||matrix.d<=0)return null
  const paint=readColor(cs.color);alpha*=paint.alpha
  if(alpha<.04)return null
  const css=win.getComputedStyle(block||parent),rtl=css.direction==='rtl',box=(block||parent).getBoundingClientRect()
  const pad=side=>(parseFloat(css['padding'+side])||0)*matrix.a
  const align=/center/.test(css.textAlign)?'center':css.textAlign==='right'||css.textAlign==='end'&&!rtl||/start|justify/.test(css.textAlign)&&rtl?'right':'left'
  const bold=Number(cs.fontWeight)>=600,italic=cs.fontStyle!=='normal'
  const style={...readFamily(cs.fontFamily),bold,italic,under,color:paint.color,alpha:Math.round(alpha*100)/100}
  style.key=JSON.stringify(style)
  return {style,block:block||parent,clips,align,rtl,upper:cs.textTransform,s:parseFloat(cs.fontSize)*matrix.d,edges:[box.left-root.left+pad('Left'),box.right-root.left-pad('Right')],...fontShape(ctx,`${italic?'italic ':''}${cs.fontWeight} 100px ${cs.fontFamily}`)}
 }
 const walk=d.createTreeWalker(el,4)
 let gap=false
 for(let node;node=walk.nextNode();){
  if(!node.data.trim()){gap=true;continue}
  const parent=node.parentElement
  if(!known.has(parent))known.set(parent,inspect(parent))
  const info=known.get(parent)
  if(!info){gap=false;continue}
  const range=d.createRange(),bits=[]
  for(const match of node.data.matchAll(/\S+/g)){
   const start=match.index,end=start+match[0].length
   range.setStart(node,start);range.setEnd(node,end)
   const rects=Array.from(range.getClientRects()).filter(r=>r.width>0)
   if(rects.length===1){bits.push({t:match[0],r:rects[0],gap:start?true:gap});continue}
   let at=start,part=null
   for(const char of match[0]){
    range.setStart(node,at);range.setEnd(node,at+=char.length)
    const r=range.getBoundingClientRect()
    if(part&&Math.abs(part.r.top-r.top)<2){part.t+=char;part.r={left:Math.min(part.r.left,r.left),right:Math.max(part.r.right,r.right),top:part.r.top,bottom:part.r.bottom}}
    else if(r.width){part={t:char,r:{left:r.left,right:r.right,top:r.top,bottom:r.bottom},gap:at-char.length===start&&(start?true:gap)};bits.push(part)}
   }
  }
  gap=/\s$/.test(node.data)
  if(!bits.length||bits.some(({r})=>info.clips.some(c=>{const x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;return x<c.left-1||x>c.right+1||y<c.top-1||y>c.bottom+1})))continue
  used.push(node)
  for(const {t,r,gap} of bits){
   const text=info.upper==='uppercase'?t.toUpperCase():info.upper==='lowercase'?t.toLowerCase():info.upper==='capitalize'?t.replace(/^\p{L}/u,c=>c.toUpperCase()):t
   frags.push({t:text,gap,l:r.left-root.left,r:r.right-root.left,b:r.top-root.top+(r.bottom-r.top)*info.asc/(info.asc+info.desc),s:info.s,style:info.style,block:info.block,align:info.align,rtl:info.rtl,edges:info.edges,asc:info.asc,desc:info.desc})
  }
 }
 return {boxes:assemble(frags,.75),hide(){
  for(const node of used){
   const mask=d.createElement('textlayer');mask.style.cssText='color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration:none!important'
   node.replaceWith(mask);mask.append(node)
   for(let n=mask.parentElement;n&&n!==el;n=n.parentElement)if(win.getComputedStyle(n).textDecorationLine!=='none')n.style.setProperty('text-decoration','none','important')
  }
 }}
}
function watchText(ctx,allow){
 for(const name of ['fillText','strokeText']){
  const paint=ctx[name]
  ctx[name]=(t,x,y)=>{
   const p=ctx.getTransform().transformPoint(new DOMPoint(x,y))
   if(allow(p.x,p.y,ctx.fillStyle))paint.call(ctx,t,x,y)
  }
 }
}
const glyphKey=(x,y)=>Math.round(x*2)+','+Math.round(y*2)
function pdfBoxes(page,data,viewport,transform,glyphs,scale){
 const rows=new Map(),claimed=new Set(),frags=[],shapes=new Map()
 for(const g of glyphs){const y=Math.round(g.y);if(!rows.has(y))rows.set(y,[]);rows.get(y).push(g)}
 let gap=false
 for(const item of data.items){
  if(typeof item.str!=='string')continue
  if(!item.str.trim()){gap=true;continue}
  const [a,b,c,d,x,y]=transform(viewport.transform,item.transform),s=Math.hypot(c,d),l=x,r=x+item.width*scale
  if(a<=0||d>=0||Math.abs(b)>a*.02||s<3||/[\ufffd\ue000-\uf8ff\u0000-\u0008]/.test(item.str)){gap=false;continue}
  const row=Math.round(y),hits=[row-1,row,row+1].flatMap(n=>rows.get(n)||[]).filter(g=>Math.abs(g.y-y)<1.5&&g.x>=l-1.5&&g.x<r-.1)
  if(!hits.length||typeof hits[0].color!=='string'){gap=false;continue}
  hits.forEach(g=>claimed.add(glyphKey(g.x,g.y)))
  if(!shapes.has(item.fontName)){
   let font=null
   try{font=page.commonObjs.get(item.fontName)}catch{}
   const name=(font?.name||'').replace(/^[A-Z]{6}\+/,''),base=name.replace(/[-,].*$/,'').replace(/(PS)?MT$/,'').replace(/([a-z])([A-Z])/g,'$1 $2').trim()
   const look=readFamily(/^(|g_.*|F\d+|CID.*|T\d.*)$/.test(base)?data.styles[item.fontName]?.fontFamily||'sans-serif':base)
   const style={...look,bold:!!(font?.bold||font?.black||/bold|black|heavy/i.test(name)),italic:!!(font?.italic||/italic|oblique/i.test(name)),under:false}
   shapes.set(item.fontName,{style,...fontShape(measure,runFont(style,100))})
  }
  const {style,asc,desc}=shapes.get(item.fontName),paint=readColor(hits[0].color),full={...style,...paint}
  full.key=JSON.stringify(full)
  frags.push({t:item.str.trim().replace(/\s+/g,' ').replace(/[ﬀ-ﬆ]/g,v=>v.normalize('NFKC')),gap:gap||/^\s/.test(item.str),l,r,b:y,s,style:full,block:null,align:null,rtl:item.dir==='rtl',asc,desc})
  gap=/\s$/.test(item.str)||!!item.hasEOL
 }
 return {boxes:assemble(frags,1/scale,viewport.width/scale),claimed}
}
function paintText(ctx,c,k){
 ctx.save();ctx.scale(k,k)
 for(const box of c.boxes)box.lines.forEach((line,i)=>{
  const rtl=box.rtl,widths=line.runs.map(r=>{ctx.font=runFont(r);return ctx.measureText(r.t).width}),total=widths.reduce((a,b)=>a+b,0)
  if(!total)return
  ctx.save();ctx.translate(line.x+(rtl?line.w:0),box.b+i*box.lh);ctx.scale(line.w/total,1)
  ctx.direction=rtl?'rtl':'ltr';ctx.textAlign=rtl?'right':'left';ctx.textBaseline='alphabetic'
  line.runs.forEach((r,j)=>{
   ctx.font=runFont(r);ctx.fillStyle=r.color;ctx.globalAlpha=r.alpha
   ctx.fillText(r.t,0,0)
   if(r.under)ctx.fillRect(rtl?-widths[j]:0,r.s*.11,widths[j],Math.max(.5,r.s*.055))
   ctx.translate(widths[j]*(rtl?-1:1),0)
  })
  ctx.restore()
 })
 ctx.restore()
}
const showsText=c=>!!c.boxes?.length&&(!!c.edited||liveText&&!['PDF','PNG'].includes($('#target').value))
function pageView(c,force=false){
 if(!force&&!showsText(c)||!c.boxes?.length)return c
 const out=document.createElement('canvas');out.width=c.width;out.height=c.height
 const ctx=out.getContext('2d');ctx.drawImage(c.base,0,0);paintText(ctx,c,c.width/c.points[0]);return out
}
function pagePicture(canvas){
 const png=canvas.toDataURL()
 if(png.length<900000)return png
 const jpg=canvas.toDataURL('image/jpeg',.93)
 return jpg.length<png.length?jpg:png
}
function rewriteBox(box,value){
 box.value=value
 const main=box.from.flatMap(l=>l.runs).reduce((a,b)=>b.t.length>a.t.length?b:a),old=new Map(box.from.map(l=>[lineText(l),l])),out=[]
 function add(t){
  const line={runs:[{...main,t}]};line.w=lineWidth(line)
  line.x=box.align==='center'?box.x+(box.w-line.w)/2:box.align==='right'?box.x+box.w-line.w:box.x
  out.push(line)
 }
 for(const row of value?value.split('\n'):[]){
  if(old.has(row)){out.push(old.get(row));continue}
  let line=''
  for(const word of row.split(' ')){
   const next=line?line+' '+word:word
   if(line&&lineWidth({runs:[{...main,t:next}]})>box.room){add(line);line=word}
   else line=next
  }
  add(line)
 }
 box.lines=out
}
const layoutText=list=>list.map(c=>c.boxes?.length?c.boxes.map(boxText).filter(Boolean).join('\n'):c.label||'').filter(Boolean).join('\n\n---\n\n')
const layoutEdited=()=>!!fixedPages?.some(c=>c.edited)
function outlineBox(){
 if(!activeBox||!fixedPages)return
 const c=fixedPages[index],ctx=page.getContext('2d'),k=page.width/c.points[0]
 ctx.save();ctx.scale(k,k);ctx.strokeStyle=palettes[theme][3];ctx.lineWidth=1.5
 const x=Math.min(activeBox.x,...activeBox.lines.map(l=>l.x)),r=Math.max(activeBox.x+activeBox.w,...activeBox.lines.map(l=>l.x+l.w))
 ctx.strokeRect(x-4,activeBox.b-activeBox.s*activeBox.asc-3,r-x+8,Math.max(1,activeBox.lines.length)*activeBox.lh+6);ctx.restore()
}
function layoutPanel(){
 if(!fixedPages||!fixedPages.length)return
 const c=fixedPages[index],target=$('#target').value,office=!['PDF','PNG'].includes(target),count=c.boxes?.length||0
 $('#liveOn').setAttribute('aria-pressed',liveText);$('#liveOff').setAttribute('aria-pressed',!liveText)
 $('#liveMode').hidden=target==='PNG'
 $('#boxes').hidden=!liveText&&target!=='PNG'
 $('#fixedNote').textContent=!count?'No live text on this page. It will be kept as a picture.':target==='PNG'?'Each page becomes one image.':!liveText?'Each page becomes one flat picture.':office?'Artwork stays in place. Text remains real text you can edit in the new file.':'Pages keep their look, with searchable text on top.'
 if(panelPage===c)return
 panelPage=c;activeBox=null
 const big=Math.max(0,...(c.boxes||[]).map(b=>b.s))
 $('#boxes').replaceChildren(...(c.boxes||[]).map((box,i)=>{
  const field=document.createElement('textarea')
  field.value=boxText(box);field.rows=Math.max(1,field.value.split('\n').length);field.dir='auto';field.spellcheck=false
  field.setAttribute('aria-label',`Text ${i+1} on page ${index+1}`)
  if(box.s>big*.8&&count>1)field.className='lead'
  field.onfocus=()=>{activeBox=box;draw(page,index);outlineBox()}
  field.onblur=()=>{activeBox=null;if(fixedPages)draw(page,index)}
  field.oninput=()=>{
   rewriteBox(box,field.value);c.edited=true;field.rows=Math.max(1,field.value.split('\n').length)
   draw(page,index);outlineBox();draw(thumbs.children[index].firstChild,index,false,true)
  }
  return field
 }))
 $('#fixedInfo').scrollTop=0
}
for(const [id,value] of [['liveOn',true],['liveOff',false]])$('#'+id).onclick=()=>{liveText=value;render()}
page.onclick=e=>{
 if(!fixedPages||$('#boxes').hidden)return
 const c=fixedPages[index],r=page.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*c.points[0],y=(e.clientY-r.top)/r.height*c.points[1]
 const hit=(c.boxes||[]).findLastIndex(b=>x>=b.x-6&&x<=b.x+b.w+6&&y>=b.b-b.s*b.asc-4&&y<=b.b+(Math.max(1,b.lines.length)-1)*b.lh+b.s*b.desc+4)
 if(hit>=0)$('#boxes').children[hit].focus()
}
function liveWeb(list){
 const [fw,fh]=list[0].points
 const parts=[`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${xml(importedFile.replace(/\.[^.]+$/,'')||'Lawha pages')}</title><style>body{margin:0;background:#e8e5df}section{container-type:inline-size;position:relative;max-width:100%;margin:0 auto 1.25rem;overflow:hidden;background:white}img{position:absolute;inset:0;width:100%;height:100%}h2,p{position:absolute;margin:0;width:max-content;white-space:pre;font-weight:400}h2>span,p>span{display:block}@media print{body{background:white}section{margin:0;break-after:page}section:last-child{break-after:auto}@page{size:${fw}pt ${fh}pt;margin:0}}</style></head><body>`]
 list.forEach((c,i)=>{
  const [w,h]=c.points,u=v=>+(v/w*100).toFixed(4)+'cqw',big=Math.max(0,...(c.boxes||[]).map(b=>b.s)),head=c.boxes?.find(b=>b.s===big)
  parts.push(`<section data-page="${i+1}" style="width:${+(w/.75).toFixed(2)}px;aspect-ratio:${w}/${h}"><img alt="${c.boxes?.length?'':xml(c.label||'Page '+(i+1))}" src="`,pagePicture(c.boxes?.length?c.base:c),'">')
  for(const box of c.boxes||[]){
   if(!box.lines.length)continue
   const tag=box===head&&c.boxes.length>1?'h2':'p',top=box.b-(box.lh-(box.asc+box.desc)*box.s)/2-box.asc*box.s
   const place=box.align==='center'?`left:${u(box.x+box.w/2)};transform:translateX(-50%)`:box.align==='right'?`right:${u(w-box.x-box.w)}`:`left:${u(box.x)}`
   parts.push(`<${tag} dir="${box.rtl?'rtl':'ltr'}" style="${place};top:${u(top)};line-height:${u(box.lh)};text-align:${box.align}">`)
   for(const line of box.lines){
    const fit=line.w/(lineWidth(line)||line.w||1),indent=box.align==='left'&&line.x-box.x>.5?`padding-left:${u(line.x-box.x)};`:''
    const squeeze=Math.abs(fit-1)>.015?`transform:scaleX(${fit.toFixed(4)});transform-origin:${box.align};`:''
    parts.push(`<span${indent||squeeze?` style="${indent}${squeeze}"`:''}>`)
    if(!lineText(line))parts.push('&nbsp;')
    for(const r of line.runs)parts.push(`<span style="font-family:${fontStack(r).replaceAll('"',"'")};font-size:${u(r.s)};color:${r.color}${r.bold?';font-weight:700':''}${r.italic?';font-style:italic':''}${r.under?';text-decoration:underline':''}${r.alpha<1?';opacity:'+r.alpha:''}">${xml(r.t)}</span>`)
    parts.push('</span>')
   }
   parts.push(`</${tag}>`)
  }
  parts.push('</section>')
 })
 parts.push('</body></html>');return new Blob(parts,{type:'text/html;charset=utf-8'})
}
const boxTop=box=>box.lines.length>1?box.b-box.lh+box.desc*box.s:box.b-box.asc*box.s
function liveDeck(list){
 const [fw,fh]=list[0].points,limit=Math.min(1,4032/Math.max(fw,fh))*Math.max(1,72/Math.min(fw,fh)),W=fw*limit,H=fh*limit
 const deck=new PptxGenJS();deck.defineLayout({name:'Source',width:W/72,height:H/72});deck.layout='Source';deck.author='Lawha'
 for(const c of list){
  const [w,h]=c.points,k=Math.min(W/w,H/h),dx=(W-w*k)/2,dy=(H-h*k)/2,slide=deck.addSlide()
  slide.addImage({data:pagePicture(c.boxes?.length?c.base:c),x:dx/72,y:dy/72,w:w*k/72,h:h*k/72,altText:c.boxes?.length?'Slide artwork':c.label||'Page'})
  for(const box of c.boxes||[]){
   if(!box.lines.length)continue
   const runs=box.lines.flatMap((line,i)=>line.runs.map((r,j)=>({text:r.t||' ',options:{softBreakBefore:i>0&&!j,fontFace:r.family,fontSize:Math.max(1,Math.round(r.s*k*10)/10),bold:r.bold,italic:r.italic,color:r.color.slice(1).toUpperCase(),transparency:Math.round((1-r.alpha)*100),rtlMode:box.rtl,...(r.under?{underline:{style:'sng'}}:{})}})))
   slide.addText(runs,{x:(dx+box.x*k)/72,y:(dy+boxTop(box)*k)/72,w:Math.max(1,box.w*k)/72,h:box.lines.length*box.lh*k/72,margin:0,wrap:false,valign:'top',align:box.align,rtlMode:box.rtl,...(box.lines.length>1?{lineSpacingMultiple:Math.round(box.lh/box.s/(box.asc+box.desc)*100)/100}:{})})
  }
 }
 return deck.write({outputType:'blob'})
}
function livePdf(list){
 let pdf
 for(const c of list){
  const [w,h]=c.points,orientation=w>h?'landscape':'portrait'
  if(pdf)pdf.addPage([w,h],orientation);else pdf=new jspdf.jsPDF({unit:'pt',format:[w,h],orientation,compress:true})
  const data=pagePicture(pageView(c,!!c.edited));pdf.addImage(data,data.startsWith('data:image/png')?'PNG':'JPEG',0,0,w,h,undefined,'FAST')
  for(const box of c.boxes||[])box.lines.forEach((line,i)=>{
   const t=lineText(line)
   if(!t.trim()||/[^\x20-\x7e\xa0-\xff•–—“”‘’…]/.test(t))return
   pdf.setFont(line.runs[0].serif?'times':'helvetica','normal');pdf.setFontSize(box.s)
   pdf.text(t,line.x,box.b+i*box.lh,{renderingMode:'invisible',horizontalScale:line.w/(pdf.getTextWidth(t)||1)})
  })
 }
 return pdf.output('blob')
}
function liveWord(list){
 const z=new JSZip(),ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships',mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document',shape='http://schemas.microsoft.com/office/word/2010/wordprocessingShape',links=[]
 let id=1
 const emu=v=>Math.round(v*12700)
 const anchor=(x,y,w,h,behind,name,graphic)=>`<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${++id}" behindDoc="${behind}" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${emu(x)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${emu(y)}</wp:posOffset></wp:positionV><wp:extent cx="${emu(w)}" cy="${emu(h)}"/><wp:wrapNone/><wp:docPr id="${id}" name="${name} ${id}"/><wp:cNvGraphicFramePr/>${graphic}</wp:anchor>`
 const body=list.map((c,i)=>{
  const k=Math.min(1,1584/Math.max(...c.points)),[w,h]=c.points.map(v=>v*k),data=pagePicture(c.boxes?.length?c.base:c),ext=data.startsWith('data:image/png')?'png':'jpeg'
  z.file(`word/media/${i}.${ext}`,data.split(',')[1],{base64:true});links.push(`media/${i}.${ext}`)
  const size=`cx="${emu(w)}" cy="${emu(h)}"`
  let out=`<w:r><w:drawing>${anchor(0,0,w,h,1,'Artwork',`<a:graphic><a:graphicData uri="${ns}drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="Artwork"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${i+1}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${size}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`)}</w:drawing></w:r>`
  for(const box of c.boxes||[]){
   if(!box.lines.length)continue
   const wide=box.w*1.15+4,x=box.align==='center'?box.x-(wide-box.w)/2:box.align==='right'?box.x+box.w-wide:box.x,high=box.lines.length*box.lh+box.s*.4
   const jc=box.align==='center'?'center':(box.align==='right')!==box.rtl?'right':'left'
   const runs=box.lines.map((line,n)=>(n?'<w:r><w:br/></w:r>':'')+line.runs.map(r=>{
    const half=Math.max(2,Math.round(r.s*k*2)),face=xml(r.family)
    return `<w:r><w:rPr><w:rFonts w:ascii="${face}" w:hAnsi="${face}" w:cs="${face}"/>${r.bold?'<w:b/><w:bCs/>':''}${r.italic?'<w:i/><w:iCs/>':''}<w:color w:val="${r.color.slice(1)}"/><w:sz w:val="${half}"/><w:szCs w:val="${half}"/>${r.under?'<w:u w:val="single"/>':''}${box.rtl?'<w:rtl/>':''}</w:rPr><w:t xml:space="preserve">${xml(r.t)}</w:t></w:r>`
   }).join('')).join('')
   const spacing=box.lines.length>1?`w:line="${Math.round(box.lh*k*20)}" w:lineRule="exact"`:'w:line="240" w:lineRule="auto"'
   out+=`<w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing>${anchor(x*k,boxTop(box)*k,wide*k,high*k,0,'Text',`<a:graphic><a:graphicData uri="${shape}"><wps:wsp><wps:cNvSpPr txBox="1"/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(wide*k)}" cy="${emu(high*k)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></wps:spPr><wps:txbx><w:txbxContent><w:p><w:pPr>${box.rtl?'<w:bidi/>':''}<w:spacing w:before="0" w:after="0" ${spacing}/><w:jc w:val="${jc}"/></w:pPr>${runs}</w:p></w:txbxContent></wps:txbx><wps:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:noAutofit/></wps:bodyPr></wps:wsp></a:graphicData></a:graphic>`)}</w:drawing></mc:Choice></mc:AlternateContent></w:r>`
  }
  const section=`<w:sectPr><w:type w:val="nextPage"/><w:pgSz w:w="${Math.round(w*20)}" w:h="${Math.round(h*20)}" w:orient="${w>h?'landscape':'portrait'}"/><w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`
  return `<w:p><w:pPr><w:spacing w:before="0" w:after="0"/><w:rPr><w:sz w:val="2"/></w:rPr>${i<list.length-1?section:''}</w:pPr>${out}</w:p>${i<list.length-1?'':section}`
 }).join('')
 const relations=items=>`<Relationships xmlns="${ns}package/2006/relationships">${items.map(([type,path],i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${type}" Target="${path}"/>`).join('')}</Relationships>`
 z.file('[Content_Types].xml',`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${mime}.main+xml"/></Types>`)
 z.file('_rels/.rels',relations([['officeDocument','word/document.xml']]))
 z.file('word/_rels/document.xml.rels',relations(links.map(path=>['image',path])))
 z.file('word/document.xml',`<w:document xmlns:w="${ns}wordprocessingml/2006/main" xmlns:wp="${ns}drawingml/2006/wordprocessingDrawing" xmlns:r="${rel}" xmlns:a="${ns}drawingml/2006/main" xmlns:pic="${ns}drawingml/2006/picture" xmlns:mc="${ns}markup-compatibility/2006" xmlns:wps="${shape}"><w:body>${body}</w:body></w:document>`)
 return z.generateAsync({type:'blob',mimeType:mime,compression:'DEFLATE'})
}
