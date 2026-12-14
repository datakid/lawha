const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],input=$('#input'),page=$('#page'),thumbs=$('#thumbs')
let importedFile='',draftSnapshot=null
const icons={lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',upload:'M12 16V3M6 9l6-6 6 6M4 15v6h16v-6',list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',ordered:'M10 6h11M10 12h11M10 18h11M3 5l2-1v5M3 15q3-3 3 0l-3 4h4',direction:'M21 5H10a4 4 0 0 0 0 8h2M12 5v15M17 5v15M3 16l3 3-3 3',break:'M4 8V3h16v5M4 16v5h16v-5M2 12h3m4 0h6m4 0h3',printer:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',sliders:'M3 7h3m4 0h11M3 17h11m4 0h3M6 5h4v4H6zM14 15h4v4h-4z',doc:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h5',grid:'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',slides:'M2 4h20M4 5v11h16V5M12 16v5M8 21l4-4 4 4',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17h.1',save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',down:'M6 9l6 6 6-6',type:'M3 7V4h12v3M9 4v16m-3 0h6m2-10h8m-4 0v10m-2 0h4',paste:'M9 5H5v16h14V5h-4M9 3h6v4H9z',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',plus:'M5 12h14M12 5v14',eye:'M2 12Q12-4 22 12Q12 28 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6'}
all('[data-i]').forEach(e=>e.innerHTML=`<svg viewBox="0 0 24 24"><path d="${icons[e.dataset.i]}"/></svg>`)
$('#logo').innerHTML=`<path fill="#c9b6ff" d="M4 11Q4 8 7 7L27 1Q30 0 30 4V27L4 35Z"/><path fill="#9872fa" d="M4 15L33 7Q36 6 36 9V31L4 37Z"/><path fill="#613bee" d="M4 19L36 14V34Q36 38 32 38H8Q4 38 4 34Z"/><path fill="white" d="M12 21h4v9h12v3H12Z"/>`
const examples=[`# The Art of Focus
Finding clarity in a noisy world

## Why focus matters
Attention shapes the way we work and live. Protecting it creates room for deeper thinking and more meaningful work.

## Daily practices
- Start with one clear priority
- Turn off unnecessary notifications
- Schedule breaks between focus sessions`, `Region | Revenue | Expenses | Profit
North | 42000 | 18000 | 24000
South | 38000 | 21000 | 17000
East | 51000 | 22000 | 29000
West | 47000 | 20000 | 27000`, `The Art of Focus
Finding clarity in a noisy world

---

Why focus matters
- Attention is a limited resource
- Distractions come at a cost
- Deep work creates real value

---

The cost of distraction
It takes 23 minutes to regain focus after an interruption.

---

Building better habits
- Start with one clear priority
- Create a distraction-free space
- Take intentional breaks

---

Less noise, more meaning
Focus on what matters most.`]
const palettes=[['Dune','#faf3e4','#24231e','#ed5a27','#d8a579','#a15937','#552f23'],['Alpine','#edf3ed','#112e2b','#358677','#a3c6b7','#5c8e82','#30534f'],['Midnight','#18203b','#f9f3e9','#ffad73','#525d93','#343e6b','#111735'],['Ink','#ffffff','#191919','#505050','#cccccc','#929292','#454545']]
palettes.push(['Horizon','#fcf9ff','#221e42','#684bd8','#cbb6ff','#8a73e4','#46338f'])
const formats=[['DOCX','ODT','PDF'],['XLSX','ODS','PDF'],['PPTX','ODP','PDF']]
formats.push(['PDF']); examples.push(examples[0])
let mode=2,theme=4,index=0,pages=[],rows=[],sample=true,timer,fmt=0
try{const d=JSON.parse(localStorage.getItem('lawha.text.v1'));if(d&&typeof d.text==='string'){mode=[0,1,2,3].includes(d.mode)?d.mode:2;theme=[0,1,2,3,4].includes(d.theme)?d.theme:0;input.value=d.text;sample=false}}catch{}
if(sample)input.value=examples[mode]
function notify(text){clearTimeout(timer);$('#toast').onclick=null;$('#toast').textContent=text;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,3400)}
function split(line,sep){if(sep==='  ')return line.trim().split(/ {2,}/);if(sep==='|')line=line.trim().replace(/^\||\|$/g,'');let out=[],word='',q=false;for(let i=0;i<line.length;i++){let c=line[i];if(c==='"'&&(q||!word.trim())){if(q&&line[i+1]==='"'){word+='"';i++}else q=!q}else if(!q&&c===sep){out.push(word.trim());word=''}else word+=c}return [...out,word.trim()]}
function wiki(text){let found=[];for(let match of text.matchAll(/^\{\|[^\n]*\n([\s\S]*?)^\|\}/gm)){let block=[],row=[];for(let raw of match[1].split('\n')){let l=raw.trim();if(l.startsWith('|-')){if(row.length)block.push(row);row=[]}else if(/^[!|]/.test(l)&&!l.startsWith('|+')){if(l[0]==='|'&&row.length&&row[0]?.header){block.push(row);row=[]}let values=l.slice(1).replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g,'$1').split(/!!|\|\|/);row.push(...values.map(v=>({header:l[0]==='!',value:v.replace(/^[^|]*=[^|]*\|/,'').replace(/'{2,}/g,'').trim()})))}}if(row.length)block.push(row);if(block.length>found.length)found=block}if(!found.length)return null;let width=Math.max(...found.map(r=>r.length));return found.map(r=>Array.from({length:width},(_,j)=>r[j]?.value||''))}
function tablePaste(e){if(mode!==1)return;let h=e.clipboardData.getData('text/html');if(!h)return;let tpl=document.createElement('template');tpl.innerHTML=h;let tables=[...tpl.content.querySelectorAll('table')].sort((a,b)=>b.querySelectorAll('td,th').length-a.querySelectorAll('td,th').length);if(!tables.length)return;e.preventDefault();opt.delimiter='tab';const matrix=[];[...tables[0].rows].forEach((r,i)=>{const row=matrix[i]??=[];let j=0;for(const cell of r.cells){while(row[j]!=null)j++;for(let y=0;y<Math.min(cell.rowSpan||1,tables[0].rows.length-i);y++){const line=matrix[i+y]??=[];for(let x=0;x<cell.colSpan;x++)line[j+x]=''}let v=cell.textContent.replace(/\s+/g,' ').trim();row[j]=v.includes('"')?'"'+v.replaceAll('"','""')+'"':v;j+=cell.colSpan}});input.value=matrix.map(row=>row.join('\t')).join('\n');changed()}
input.onpaste=e=>{tablePaste(e);if(!e.defaultPrevented&&sample&&e.clipboardData.getData('text/plain'))input.select()}
const measure=document.createElement('canvas').getContext('2d'),font=(s,serif)=>`${s}px ${serif?'Georgia, "Times New Roman", serif':'Arial,sans-serif'}`
function wrap(t,width,size,serif){measure.font=font(size,serif);let lines=[],line='';for(let w of t.split(/\s+/)){if(measure.measureText(line+' '+w).width>width&&line){lines.push(line);line=''}if(measure.measureText(w).width>width){for(let c of w){if(measure.measureText(line+c).width>width){lines.push(line);line=''}line+=c}}else line+=(line?' ':'')+w}return [...lines,line]}
const clean=t=>t.trim().replace(/^#{1,6}\s+/,'').replace(/^[-*]\s+/,'• ')
function layout(){pages=[];rows=[];setupPaper();if(!input.value.trim())return
if(input.value.length>500000||input.value.split('\n').length>15000){warning='Split your text into smaller parts (500,000 characters or 15,000 lines).';return}
if(mode===1)return sheetLayout()
if(sections().length>500){warning='Too many sections. Split your file into fewer than 500 sections.';return}
for(let [section,chunk] of sections().entries()){if(!chunk)continue;let a=chunk.split('\n').map(t=>t.trim());if(mode!==2){documentLayout(a,section);continue}
let title=clean(a.shift()),body=a.map(clean).filter(Boolean),first=pages.length===0,s=first?130:85,b=first?35:36,lines,y;do{lines=[];y=0;for(let line of richWrap(title,first?675:810,s,true)){lines.push({...line,x:80,y,s,w:first?675:810,serif:true});y+=s*.98}y+=32;for(let raw of body){for(let line of richWrap(raw,first?690:760,b,false)){lines.push({...line,x:83,y,s:b,w:first?690:760});y+=b*1.28}y+=15}if(y<465||b<=23)break;s=Math.max(46,s-6);b-=1}while(true);let group=[];function add(){if(!group.length)return;let start=group[0].y,h=group.at(-1).y+group.at(-1).s-start;group.forEach(l=>l.y+=Math.max(127,(666-h)/2)-start);pages.push({lines:group,section});group=[]}for(let l of lines){if(group.length&&l.y+l.s-group[0].y>485)add();group.push(l)}add()}}
function measureText(t,s){measure.font=font(s);return measure.measureText(t).width}
