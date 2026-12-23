const initial=settings.map(s=>({...s})),dialogBox=$('#settings')
function pageLabel(){const p=pages[index];return `${index+1} / ${pages.length}`+(p?.first?` · Rows ${p.first}–${p.last} · Cols ${p.from+1}–${p.to}`:'')+(warning?' · '+warning:'')}
function ink(l,p){return l.inv?(theme===2?'#141420':'#ffffff'):l.accent?p[3]:p[2]}
function paintLine(c,l,p){
 const rtl=isRTL(l.t),base=font(l.s,l.serif);c.fillStyle=ink(l,p);c.font=base;c.direction=rtl?'rtl':'ltr';c.textAlign=rtl?'right':'left'
 const x=l.x+(rtl?l.w:0),y=l.y+l.s*.8
 if(!l.runs)return c.fillText(l.t,x,y,l.w)
 c.save();c.translate(x,y)
 const widths=l.runs.map(run=>{c.font=(run.bold?'bold ':'')+base;return c.measureText(run.text).width})
 c.scale(Math.min(1,l.w/widths.reduce((a,b)=>a+b,0)),1)
 l.runs.forEach((run,i)=>{c.font=(run.bold?'bold ':'')+base;c.fillText(run.text,0,0);c.translate(widths[i]*(rtl?-1:1),0)})
 c.restore()
}
function composition(i){
 const item=pages[i],palette=palettes[theme],boxes=[],lines=[]
 let slide=null
 if(mode===2){
  const h=paperH-(opt.number?48:0),k=Math.min((paperW-margin*2)/1280,(h-margin*2)/720)
  slide={x:(paperW-1280*k)/2,y:(h-720*k)/2,w:k*1280,h:k*720}
  for(const l of item.lines)lines.push({...l,x:slide.x+l.x*k,y:slide.y+l.y*k,s:l.s*k,w:l.w*k,color:slideColors(i)[2]})
 }else{
  boxes.push([0,0,paperW,paperH,palette[1]])
  if(item.rule)boxes.push([margin+12,margin+6,85,6,palette[3]])
  for(const b of item.bands||[])boxes.push([b.x,b.y,b.w,b.h,b.inv?palette[3]:b.odd?['#fffaf1','#fafdfa','#252f51','#f2f2f2','#f1edff'][theme]:palette[1]])
  for(const l of item.lines)lines.push({...l,color:ink(l,palette)})
 }
 if(opt.number)lines.push({x:paperW/2-22,y:paperH-margin-29,w:100,s:18,t:`${i+1} / ${pages.length}`,color:slide?'#222222':palette[2]})
 return {boxes,lines,slide}
}
function draw(canvas,i,bg=false,small=false){
 if(fixedPages){const source=fixedPages[i],k=small?Math.min(256/source.width,144/source.height):1;canvas.width=small?256:source.width;canvas.height=small?144:source.height;const w=source.width*k,h=source.height*k;const x=canvas.getContext('2d'),live=showsText(source);x.translate((canvas.width-w)/2,(canvas.height-h)/2);x.drawImage(live?source.base:source,0,0,w,h);if(live)paintText(x,source,w/source.points[0]);return}
 const k=small?Math.min(256/paperW,144/paperH):1
 canvas.width=small?256:Math.round(paperW);canvas.height=small?144:Math.round(paperH)
 const c=canvas.getContext('2d'),{boxes,lines,slide}=composition(i)
 c.translate((canvas.width-paperW*k)/2,(canvas.height-paperH*k)/2);c.scale(k,k);c.fillStyle='white';c.fillRect(0,0,paperW,paperH)
 for(const [x,y,w,h,color] of boxes){c.fillStyle=color;c.fillRect(x,y,w,h)}
 if(slide)c.drawImage(slideCanvas(i,true,small),slide.x,slide.y,slide.w,slide.h)
 if(!bg)for(const l of lines)paintLine(c,{...l,inv:false,accent:false},[null,null,l.color])
}
async function exportPdf(ids){
 const box=$('#pdfJob'),meter=$('#pdfMeter'),label=$('#pdfState')
 if(ids.length>500)throw new RangeError('Select up to 500 PDF pages at a time in Page setup.')
 meter.max=ids.length;meter.value=0
 $('#pdfCancel').onclick=()=>box.close()
 box.showModal()
 let tick=0,pixels=0
 try{
 const format=[paperW/2,paperH/2],orientation=opt.orientation,pdf=new window.jspdf.jsPDF({unit:'pt',format,orientation,compress:true,putOnlyUsedFonts:true})
 pdf.setProperties({title:clean(input.value.split('\n')[0]).slice(0,100),creator:'Lawha'})
 async function yieldPage(j){
  label.textContent=`Building page ${j+1} of ${ids.length}…`;meter.value=j
  await new Promise(resolve=>setTimeout(resolve,12))
  if(!box.open)throw new DOMException('Cancelled','AbortError')
  tick=performance.now()
 }
 for(const [j,i] of ids.entries()){
  if(!j||performance.now()-tick>55)await yieldPage(j)
  if(j)pdf.addPage(format,orientation)
  const {boxes,lines,slide}=composition(i)
  for(const [x,y,w,h,color] of boxes){pdf.setFillColor(color);pdf.rect(x/2,y/2,w/2,h/2,'F')}
  if(slide)pdf.addImage(slideCanvas(i,true).toDataURL('image/jpeg',.94),'JPEG',slide.x/2,slide.y/2,slide.w/2,slide.h/2)
  for(const l of lines){
   if(!l.t)continue
   if(performance.now()-tick>70)await yieldPage(j)
   if(/[^\x20-\x7e\xa0-\xff•–—“”‘’…]/.test(l.t)){
    const c=document.createElement('canvas'),k=Math.min(6,Math.max(1,56/l.s));c.width=Math.ceil(l.w*k);c.height=Math.ceil(l.s*1.6*k)
    pixels+=c.width*c.height
    if(pixels>100000000)throw new RangeError('Too much rasterized text. Select fewer pages or use Print → Save as PDF.')
    const ctx=c.getContext('2d');ctx.scale(k,k);paintLine(ctx,{...l,x:0,y:l.s*.22,inv:false,accent:false},[null,null,l.color]);pdf.addImage(c,'PNG',l.x/2,(l.y-l.s*.22)/2,c.width/k/2,c.height/k/2)
   }else{
    pdf.setFont(l.serif?'times':'helvetica','normal');pdf.setFontSize(l.s/2);pdf.setTextColor(l.color)
    const runs=l.runs||[{text:l.t}],face=l.serif?'times':'helvetica'
    const widths=runs.map(run=>{pdf.setFont(face,run.bold?'bold':'normal');return pdf.getTextWidth(run.text)})
    const total=widths.reduce((a,b)=>a+b,0),stretch=Math.min(1,l.w/(2*total))
    let x=l.x/2+(isRTL(l.t)?l.w/2-total*stretch:0)
    runs.forEach((run,i)=>{pdf.setFont(face,run.bold?'bold':'normal');pdf.text(run.text,x,(l.y+l.s*.8)/2,{horizontalScale:stretch});x+=widths[i]*stretch})
   }
  }
 }
 meter.value=ids.length;label.textContent='Finalizing PDF…'
 await new Promise(resolve=>setTimeout(resolve,20))
 if(!box.open)throw new DOMException('Cancelled','AbortError')
 return pdf.output('blob')
 }finally{box.close()}
}
function selection(){
 const raw=$('#range').value.trim();if(!raw)return pages.map((_,i)=>i)
 const ids=new Set()
 for(const part of raw.split(',')){
  const match=part.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);if(!match)return []
  const a=+match[1],b=+(match[2]??a);if(a<1||b<a||b>pages.length)return []
  for(let i=a;i<=b;i++)ids.add(i-1)
 }
 return [...ids].sort((a,b)=>a-b)
}
function proof(){
 const c=$('#proof');c.hidden=!pages.length
 if(pages.length){c.width=page.width;c.height=page.height;c.getContext('2d').drawImage(page,0,0)}
 $('#sheetInfo').textContent=pages.length?`${index+1} / ${pages.length}`:'No pages'
 $('#back').disabled=!index;$('#forward').disabled=index>=pages.length-1
 const ids=selection();$('#print').disabled=$('#makePDF').disabled=!ids.length
 $('#status').textContent=!pages.length?'Add text to preview.':!ids.length?'Enter valid pages, e.g. 1-2.':warning||(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff•–—“”‘’…]/.test(input.value)?'Some lines will be images in direct PDF. Try Print → Save as PDF for selectable text.':`${ids.length} page${ids.length===1?'':'s'} selected`)
}
function openSetup(){
 $('#range').value='';all('[data-for]').forEach(el=>el.hidden=!el.dataset.for.includes(String(mode)))
 for(const key in opt){let el=$('#'+key);if(el.type==='checkbox')el.checked=opt[key];else el.value=opt[key]}
 proof();if(!dialogBox.open)dialogBox.showModal()
}
$('#setup').onclick=openSetup;$('#done').onclick=()=>dialogBox.close()
$('#reset').onclick=()=>{settings[mode]={...initial[mode]};render();openSetup()}
$('#range').oninput=proof
for(const key in defaults){const el=$('#'+key);el.onchange=()=>{
 opt[key]=el.type==='checkbox'?el.checked:typeof defaults[key]==='number'?Number(el.value):el.value
 index=0;render();proof()
}}
$('#back').onclick=()=>{show(index-1);proof()};$('#forward').onclick=()=>{show(index+1);proof()}
$('#makePDF').onclick=()=>{const ids=selection();if(!ids.length)return;dialogBox.close();download(ids)}
const printStyle=document.createElement('style');document.head.append(printStyle)
function preparePrint(ids,out=$('#printout')){
 out.replaceChildren()
 const [pw,ph]=fixedPages?fixedPages[0].points:[paperW/2,paperH/2]
 if(out.id==='printout')printStyle.textContent=`@page{size:${pw}pt ${ph}pt;margin:0}`
 function node(tag,attrs,parent){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value)
  parent.append(el);return el
 }
 for(const i of ids){
  if(fixedPages){
   const root=node('svg',{viewBox:`0 0 ${pw} ${ph}`,width:'100%',height:'100%'},out)
   node('image',{href:pageView(fixedPages[i]).toDataURL(),x:0,y:0,width:pw,height:ph},root);continue
  }
  const root=node('svg',{viewBox:`0 0 ${paperW} ${paperH}`,width:'100%',height:'100%'},out)
  const {boxes,slide,lines}=composition(i)
  for(const [x,y,width,height,fill] of boxes)node('rect',{x,y,width,height,fill},root)
  if(slide)node('image',{href:slideCanvas(i,true).toDataURL('image/jpeg',.93),x:slide.x,y:slide.y,width:slide.w,height:slide.h},root)
  for(const l of lines){
   const text=node('text',{x:l.x+(isRTL(l.t)?l.w:0),y:l.y+l.s*.8,direction:isRTL(l.t)?'rtl':'ltr',fill:l.color,'font-family':l.serif?'Tinos, serif':'Arimo, sans-serif','font-size':l.s,'xml:space':'preserve'},root)
   for(const run of l.runs||[{text:l.t}])node('tspan',{'font-weight':run.bold?'bold':'normal'},text).textContent=run.text
  }
 }
}
$('#print').onclick=()=>{const ids=selection();if(!ids.length)return;dialogBox.close();preparePrint(ids);window.print()}
window.onbeforeprint=()=>{if(!$('#printout').children.length)preparePrint(pages.map((_,i)=>i))}
window.onafterprint=()=>$('#printout').replaceChildren()
