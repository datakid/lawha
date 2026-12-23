function horizon(c,i,p,mini){
 const night=p[1]==='#221e42',v=i%5
 let seed=81+i*37
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const sky=c.createLinearGradient(230,490,1040,-50)
 const colors=night?['#221e42','#362973','#6046b7']:['#fffaf4','#f7effb','#d6ceff']
 colors.forEach((color,k)=>sky.addColorStop(k/2,color));c.fillStyle=sky;c.fillRect(0,0,1280,720)
 const x=[1004,1080,991,1120,1010][v],y=[262,345,214,270,340][v],r=[137,87,115,148,110][v]
 const glow=c.createRadialGradient(x,y,0,x,y,470);glow.addColorStop(0,'#ffb076a6');glow.addColorStop(1,'#ffb07600');c.fillStyle=glow;c.fillRect(0,0,1280,720)
 const sun=c.createLinearGradient(0,y-r,0,y+r);sun.addColorStop(0,night?'#ffced3':'#ff816d');sun.addColorStop(1,'#ffd797');c.fillStyle=sun;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
 const ridges=['#e9b7d2','#c5a2e2','#9b86dc','#7664ca','#5146ac','#32297b','#1f1a50']
 for(let j=0;j<7;j++){
  let heights=[0,0]
  for(let a=77;a>.45;a*=.56){let more=[];for(let k=1;k<heights.length;k++)more.push(heights[k-1],(heights[k-1]+heights[k])/2+(rand()-.5)*a);more.push(0);heights=more}
  c.beginPath();c.moveTo(0,720)
  heights.forEach((d,k)=>{const u=k/(heights.length-1),h=672+41*j-(495-13*j)*Math.pow(u,2.1)+Math.sin(12*u+j*1.7+i)*38+Math.sin(26*u+j*2+i)*14+d+v*11;c.lineTo(1280*u,h)})
  c.lineTo(1280,720);c.closePath();c.fillStyle=ridges[j];c.fill()
 }
 if(mini)return
 c.fillStyle=night?'white':'#39305b'
 for(const [a,b,s] of [[762,190,1],[825,138,.72],[721,238,.55],[877,165,.44],[788,244,.38]]){c.save();c.translate(a,b);c.rotate(-.28);c.scale(s,s);c.beginPath();c.moveTo(-20,-6);c.quadraticCurveTo(-7,-6,0,0);c.quadraticCurveTo(10,-9,20,-6);c.quadraticCurveTo(8,-4,0,5);c.quadraticCurveTo(-7,-3,-20,-6);c.fill();c.restore()}
 const pixels=c.getImageData(0,0,1280,720),d=pixels.data
 for(let k=0;k<d.length;k+=4){const grain=(rand()-.5)*(d[k]<200?27:11);d[k]+=grain;d[k+1]+=grain;d[k+2]+=grain}c.putImageData(pixels,0,0)
}
function landscape(c,i,p,mini=false){if(p[0]==='Horizon')return horizon(c,i,p,mini);let seed=97+i*331,r=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296),variant=i%5
let x=[983,1090,966,1170,1010][variant],y=[293,395,250,315,340][variant],radius=[176,108,139,200,160][variant]
if(p[0]==='Ink'){c.strokeStyle=p[2];c.lineWidth=2;for(let k=0;k<25;k++){c.beginPath();c.ellipse(1080,350,148+k*6,260+k*5,k*.024,0,7);c.stroke()}return}
if(p[0]==='Midnight'&&variant!==2){c.fillStyle='#ffffffbb';for(let n=0;n<90;n++){c.beginPath();c.arc(830+r()*450,r()*550,1+r()*1.5,0,7);c.fill()}}
c.fillStyle=p[3];c.beginPath();c.arc(x,y,radius,0,7);c.fill()
let shapes=[[[609,585,567,579,550,536,486,455,391,366,326,288,262],[640,615,610,608,584,566,578,537,497,444,417,384,321],[674,663,634,660,627,628,619,593,547,523,482,430,403],[700,691,692,672,681,657,678,652,630,580,551,515,474]],[[615,633,643,690,714,758,774,705,660,600,495,410,384],[650,673,690,710,750,770,780,751,697,640,519,452,438],[700,715,728,740,762,780,798,796,755,668,614,542,492],[745,750,750,788,786,789,805,810,795,732,663,612,550]],[[690,681,660,672,681,654,599,551,481,401,366,280,234],[719,707,692,701,695,688,655,574,536,482,422,360,303],[750,732,720,710,701,710,685,648,562,519,491,432,391],[800,753,753,742,746,740,722,711,665,654,600,522,490]]]
let hills=shapes[variant===0?0:variant%2?1:2]
for(let [j,heights] of hills.entries()){c.fillStyle=[p[4],p[5],p[6],theme===2?'#0b1127':'#201f1c'][j];c.beginPath();c.moveTo(0,720);let noise=0,fine=0;for(let k=0;k<=1280;k++){let u=k*12/1280,a=Math.floor(u),f=u-a;noise=noise*.976+(r()-.5)*4;fine=fine*.78+(r()-.5)*3;c.lineTo(k,heights[a]*(1-f)+(heights[a+1]||0)*f+noise+fine+3*Math.sin(k/35+j))}c.lineTo(1280,720);c.fill()}
if(mini)return
let base=parseInt(p[1].slice(3,5),16),pixels=c.getImageData(0,0,1280,720),d=pixels.data;for(let k=0;k<d.length;k+=4){let v=(r()-.5)*(d[k+1]===base?12:44);d[k]+=v;d[k+1]+=v;d[k+2]+=v}c.putImageData(pixels,0,0)
if(!variant||variant===4){c.fillStyle=theme===2?'white':'#24211e';for(let [a,b,s] of [[749,206,1.1],[795,177,.73],[732,155,.6],[825,225,.52],[689,184,.48]]){c.save();c.translate(a,b);c.scale(s,s);c.rotate(-.2);c.beginPath();c.moveTo(-19,-5);c.quadraticCurveTo(-8,-6,0,0);c.quadraticCurveTo(8,-8,19,-7);c.quadraticCurveTo(6,-4,0,4);c.quadraticCurveTo(-8,-3,-19,-5);c.fill();c.restore()}}}
function slideColors(i){let p=palettes[theme];return mode===2&&i%5===2?[p[0],p[2],p[1],p[3],p[4],p[5],p[6]]:p}
function slideCanvas(i,bg=false,small=false){const canvas=document.createElement('canvas'),p=slideColors(i);canvas.width=small?256:1280;canvas.height=small?144:720;const c=canvas.getContext('2d',{willReadFrequently:!small});if(small)c.scale(.2,.2);c.fillStyle=p[1];c.fillRect(0,0,1280,720);landscape(c,i,p,small);c.fillStyle=p[3];c.fillRect(83,89,74,7);if(!bg)for(const l of pages[i].lines)paintLine(c,l,p);return canvas}
function fit(){let stage=$('.stage'),s=getComputedStyle(stage),w=stage.clientWidth-2*parseFloat(s.paddingLeft),h=stage.clientHeight-2*parseFloat(s.paddingTop);page.style.width=Math.floor(Math.min(w,h*page.width/page.height))+'px';page.style.height='auto'}
new ResizeObserver(fit).observe($('.stage'))
function peekPage(){
 const peek=$('#peek'),mini=peek.firstChild
 peek.hidden=page.hidden
 if(page.hidden||!document.body.classList.contains('focus'))return
 mini.width=416;mini.height=Math.round(416*page.height/page.width)
 mini.getContext('2d').drawImage(page,0,0,mini.width,mini.height)
 peek.lastChild.textContent=$('#position').textContent
}
function paintScene(){
 const c=$('#scene').getContext('2d',{willReadFrequently:true}),p=palettes[theme]
 c.fillStyle=p[1];c.fillRect(0,0,1280,720);landscape(c,0,p)
}
function show(i){index=Math.max(0,Math.min(i,pages.length-1));page.hidden=!pages.length;$('#empty').hidden=!!pages.length;$('#earlier').disabled=!index;$('#later').disabled=index>=pages.length-1;$('#empty').textContent=warning||'Type or paste text to see your preview';$('#position').textContent=page.hidden?'':(mode===2?'Slide ':'Page ')+pageLabel();if(page.hidden)return peekPage();draw(page,index);peekPage();fit();layoutPanel();[...thumbs.children].forEach((b,j)=>b.classList.toggle('active',index===j));let b=thumbs.children[index];thumbs.scrollLeft+=b.getBoundingClientRect().left-thumbs.getBoundingClientRect().left-(thumbs.clientWidth-b.clientWidth)/2}
const lazyThumbs=window.IntersectionObserver&&new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting&&thumbs.contains(e.target)){draw(e.target,Number(e.target.dataset.page),false,true);lazyThumbs.unobserve(e.target)}}},{root:thumbs,rootMargin:'200px'})
function dress(){const p=palettes[theme],s=document.documentElement.style;for(const [name,color] of [['paper',p[1]],['ink',p[2]],['accent',p[3]],['tint',p[4]]])s.setProperty('--'+name,color);s.colorScheme=theme===2?'dark':'light'}
function render(){dress();if(fixedPages){pages=fixedPages;warning=''}else layout();lazyThumbs?.disconnect();thumbs.replaceChildren();pages.forEach((p,i)=>{let b=document.createElement('button'),c=document.createElement('canvas');if(lazyThumbs&&pages.length>20){c.width=256;c.height=144;c.dataset.page=i;lazyThumbs.observe(c)}else draw(c,i,false,true);b.append(c,String(i+1));b.onclick=()=>show(i);thumbs.append(b)});show(index);$('#count').textContent=mode===1?(pages.length?rows.length:0)+' rows':(input.value.match(/\S+/g)||[]).length+' words';$('#save').disabled=!pages.length;$('#preset').textContent=palettes[theme][0];$('#theme canvas').getContext('2d').drawImage($('#themes').children[theme].firstChild,0,0);[...$('#themes').children].forEach((b,i)=>b.classList.toggle('active',i===theme));if(!sample&&!importedFile)try{localStorage.setItem('lawha.text.v1',JSON.stringify({mode,theme,text:input.value}))}catch{notify('Local saving unavailable')}}
function cursorPage(){let section=sections(input.value.slice(0,input.selectionStart)).length-1;let n=pages.findIndex(p=>p.section===section);return n<0?pages.length-1:n}
function changed(e){sample=false;index=0;render();if(mode!==1&&e?.inputType&&e.inputType!=='insertFromPaste'){let n=cursorPage();if(n>0)show(n)}}
input.oninput=changed
input.onclick=()=>{if(mode!==1&&pages.length)show(cursorPage())}
input.onkeyup=e=>{if(!/^(Arrow|Page|Home|End)/.test(e.key)||mode===1||!pages.length)return;const n=cursorPage();if(n!==index)show(n)}
$('#clear').onclick=()=>{let before=input.value,was=sample;input.value='';changed();input.focus();notify('Text cleared · Click to undo');$('#toast').onclick=()=>{if(!input.value){input.value=before;sample=was;render();if(was&&!importedFile)try{localStorage.setItem('lawha.text.v1',JSON.stringify({mode,theme,text:before}))}catch{}}$('#toast').hidden=true}}
$('#paste').onclick=async()=>{try{if(mode===1&&navigator.clipboard.read){let data=await navigator.clipboard.read();for(let item of data)if(item.types.includes('text/html')){let html=await (await item.getType('text/html')).text(),done=false;tablePaste({clipboardData:{getData:()=>html},preventDefault:()=>done=true});if(done)return}}let t=await navigator.clipboard.readText();if(!t)throw Error();input.value=t;changed()}catch{input.focus();input.select();notify('Use Ctrl+V or ⌘V to paste')}}
function insertText(t){const pos=input.selectionStart;input.focus();input.setRangeText(t,pos,pos,'end');changed();if(mode!==1)show(cursorPage())}
$('#insert').onclick=()=>insertText(mode===1?'\t':'\n\n---\n\n')
$('#heading').onclick=()=>markLines('heading')
input.onkeydown=e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&mode!==1){e.preventDefault();$('#insert').click()}}
function switchMode(i){if(fixedPages)return fixedTarget(['DOCX','XLSX','PPTX','PDF'][i]);mode=i;index=0;fmt=0;$('#heading').hidden=i===1||i===2;$('#bold').hidden=$('#bullets').hidden=$('#numbered').hidden=i===1;all('#tools>span').forEach(el=>el.hidden=i===1);$('#tip').innerHTML=i===1?'Paste a table or delimited text':`Type <kbd>---</kbd> between ${i===2?'slides':'pages'}`;$('#insert').title=i===1?'Insert tab':'Insert break (Ctrl/⌘ + Enter)';if(sample)input.value=examples[i];all('nav button').forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',j===i)});$('#insertLabel').textContent=['Page break','Insert tab','Slide break','Page break'][i];$('#files').replaceChildren();formats[i].forEach((f,j)=>{let b=document.createElement('button');b.textContent=f+'  ·  '+[ ['Word','Excel','PowerPoint','Fixed layout'][i],'OpenDocument','Fixed layout'][j];b.onclick=()=>{if(f==='PDF')return openSetup();fmt=j;setFormat();download()};$('#files').append(b)});addOutput('HTML  ·  Designed pages',()=>pageDownload('HTML'));addOutput('HTML  ·  Clean text',()=>pageDownload('HTML',true));addOutput('PNG  ·  Images ZIP',()=>pageDownload('PNG'));const md=document.createElement('button');md.textContent='MD  ·  Markdown source';md.onclick=()=>download(null,true);$('#files').append(md);setFormat();render()}
function setFormat(){let f=formats[mode][fmt];$('#extension').textContent=f;$('#save').title='Download '+f;[...$('#files').children].forEach((b,i)=>b.classList.toggle('active',i===fmt))}
all('nav button').forEach((b,i)=>b.onclick=()=>switchMode(i))
palettes.forEach((p,i)=>{let b=document.createElement('button'),c=document.createElement('canvas');c.width=160;c.height=90;let ctx=c.getContext('2d');ctx.fillStyle=p[1];ctx.fillRect(0,0,160,90);ctx.scale(.125,.125);landscape(ctx,0,p,true);b.append(c,p[0]);b.onclick=()=>{theme=i;render()};$('#themes').append(b)})
document.addEventListener('click',e=>{for(let [a,b] of [['theme','themes'],['formats','files']]){let btn=$('#'+a),menu=$('#'+b);menu.hidden=!(btn.contains(e.target)&&menu.hidden);btn.setAttribute('aria-expanded',!menu.hidden)}})
$('#earlier').onclick=()=>show(index-1);$('#later').onclick=()=>show(index+1)
$('#focus').onclick=()=>{const on=document.body.classList.toggle('focus');$('#focus').setAttribute('aria-pressed',on);$('#focus').title=on?'Show preview (Esc)':'Focus on text (Ctrl/⌘ + .)';if(on){paintScene();peekPage()}if(!fixedPages)input.focus()}
$('#peek').onclick=()=>$('#focus').click()
$('#expand').onclick=()=>{let full=$('.preview').classList.toggle('full');$('#expand').title=full?'Exit expanded preview':'Expand preview';$('#expand').setAttribute('aria-label',$('#expand').title);$('#expand i').innerHTML=full?'✕':`<svg viewBox="0 0 24 24"><path d="${icons.expand}"/></svg>`}
$('#help').onclick=()=>$('dialog').showModal();$('#close').onclick=()=>$('dialog').close();$('#sample').onclick=()=>{if(!sample&&input.value&&!confirm('Replace current text with an example?'))return;if(importedFile){$('dialog').close();return notify('Return to your draft first')}sample=true;switchMode(mode);try{localStorage.setItem('lawha.text.v1',JSON.stringify({mode,theme,text:input.value}))}catch{}$('dialog').close()}
document.onkeydown=e=>{if($('dialog[open]'))return;if((e.ctrlKey||e.metaKey)&&e.key==='.'){e.preventDefault();return $('#focus').click()}if(e.key==='Escape'){document.body.click();if($('.full'))$('#expand').click();else if(document.body.classList.contains('focus'))$('#focus').click()}if(e.target.matches?.('textarea,input,select'))return;if(e.key==='ArrowLeft')show(index-1);if(e.key==='ArrowRight')show(index+1)}
$('#save').onclick=()=>fixedPages?pageDownload($('#target').value):mode===3?openSetup():download();switchMode(mode)
if(location.protocol!=='file:'){
$('.offline').textContent='Local only'
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('.offline').textContent='On device').catch(()=>{})
}
