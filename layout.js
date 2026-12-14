const defaults={paper:'A4',orientation:'portrait',margin:36,size:12,number:false,fit:'width',header:true,delimiter:'auto',design:'Editorial',split:'manual'}
const settings=[{}, {orientation:'landscape',size:10}, {paper:'Slide',orientation:'landscape',margin:0}, {number:true}].map(v=>({...defaults,...v}))
let opt,paperW,paperH,margin,warning=''
function setupPaper(){
 opt=settings[mode];warning='';margin=opt.margin*2
 let [a,b]={A4:[595.28,841.89],Letter:[612,792],Legal:[612,1008],A3:[841.89,1190.55],Slide:[540,960]}[opt.paper]
 if(opt.orientation==='landscape')[a,b]=[b,a]
 paperW=a*2;paperH=b*2
}
function sections(text=input.value){
 const re=mode===2&&opt.split==='headings'?/^[ \t]*(?:-{3,}|\*{3,})[ \t]*$|(?=^#{1,2}[ \t]+)/m:/^[ \t]*(?:-{3,}|\*{3,})[ \t]*$/m
 return text.replaceAll('\f','\n---\n').split(re).map(x=>x.trim())
}
function paragraphs(){return sections().filter(Boolean).flatMap((block,k)=>block.split('\n').map((s,i)=>({s:s.trim(),first:!i,br:k>0&&!i})))}
function documentLayout(a,section){
 const plain=mode===3&&opt.design==='Simple', compact=mode===3&&opt.design==='Compact',w=paperW-2*margin-24,x=margin+12,end=paperH-margin-(opt.number?42:12)
 let p,y
 function start(){p={lines:[],section,rule:!plain};pages.push(p);y=margin+(plain?12:39)}
 start()
 a.forEach((raw,i)=>{
  if(!raw){y+=opt.size*(compact?.55:1.1);return}
  const sub=/^#{2,6}\s/.test(raw),title=!sub&&(/^#\s/.test(raw)||(!i&&!/^[-*]\s/.test(raw))),s=opt.size*2*(title?(compact?1.55:2.3):sub?1.45:1),serif=(title||sub)&&!plain,leading=s*(compact?1.16:1.34)
  const lines=richWrap(clean(raw),w,s,serif)
  if(p.lines.length&&y+Math.min(2,lines.length)*leading+((title||sub)&&i<a.length-1?opt.size*3:0)>end)start()
  for(let line of lines){if(y+s>end)start();p.lines.push({...line,x,y,s,w,serif,accent:sub&&!plain});y+=leading}
  y+=compact?3:8
 })
}
function records(text,sep){
 if(sep==='  ')return text.split('\n').filter(x=>x.trim()).map(x=>split(x,sep))
 const out=[];let row=[],value='',quoted=false,wasQuoted=false
 function cell(){row.push(wasQuoted?value:value.trim());value='';wasQuoted=false}
 for(let i=0;i<=text.length;i++){
  const ch=text[i]??'\n'
  if(ch==='"'&&(quoted||!value.trim())){
   if(quoted&&text[i+1]==='"'){value+='"';i++}else{quoted=!quoted;wasQuoted=true}
  }else if(!quoted&&(ch===sep||ch==='\n')||i===text.length){
   cell();if(ch==='\n'){
    if(row.length>1||row[0]){
     if(sep==='|'&&row.length>2&&!row[0]&&!row.at(-1)){row.shift();row.pop()}
     if(sep!=='|'||!row.every(v=>/^:?-{2,}:?$/.test(v)))out.push(row)
    }row=[]
   }
  }else value+=ch
 }
 if(quoted){warning='Unclosed quote — check source';return []}
 return out
}
function readTable(){
 const text=input.value, auto=opt.delimiter==='auto'
 if(auto){const t=wiki(text);if(t)return t}
 let sep={tab:'\t',spaces:'  '}[opt.delimiter]||opt.delimiter
 if(auto){let best=0;sep='\t';const probe=text.split('\n',100).join('\n').replace(/"(?:[^"]|"")*"/g,'').split('\n');for(const candidate of ['\t','|',';',',','  ']){
  let score=0;for(const line of probe){if(line.includes(candidate))score+=1+Math.min(5,line.split(candidate).length-1)*.1}
  score*=candidate==='\t'?3:candidate==='|'?1.2:candidate==='  '?.5:1
  if(score>best){best=score;sep=candidate}
 }}
 const data=records(text,sep)
 if(data.some(r=>r.length!==data[0].length))warning='Uneven rows kept · check delimiter'
 return data
}
function sheetLayout(){
 rows=readTable();if(!rows.length)return
 const n=rows.reduce((m,r)=>Math.max(m,r.length),1),s=opt.size*2,line=s*1.26,pad=s*.48,W=paperW-2*margin,H=paperH-2*margin-(opt.number?42:0)
 if(n>512||n*rows.length>150000){warning='Table too wide or large. Check the delimiter or split your file.';return}
 const widths=Array(n).fill(s*5)
 for(const r of rows)r.forEach((v,j)=>widths[j]=Math.min(W,s*23,Math.max(widths[j],measureText(v.slice(0,120),s)+pad*2+2)))
 let groups=[],left=0,total=0
 widths.forEach((w,j)=>{if(opt.fit==='panels'&&total+w>W&&total){groups.push([left,j,total]);left=j;total=0}total+=w});groups.push([left,n,total])
 for(let [from,to,sum] of groups){
  const stretch=Math.min(1.6,Math.max(1,W/sum)),cols=widths.slice(from,to).map(w=>w*stretch)
  let scale=Math.min(1,W/sum),height=0
  const data=rows.map(r=>{
   const cells=cols.map((w,j)=>(r[from+j]||'').split('\n').flatMap(v=>wrap(v,w-pad*2,s)))
   let count=cells.reduce((m,c)=>Math.max(m,c.length),1);height+=count*line+2*pad;return {cells,count}
  })
  if(opt.fit==='one')scale=Math.min(scale,H/height)
  if(scale*s<12)warning='Small print · try panels or larger paper'
  let p,y;const maxH=H/scale,repeat=opt.header&&(data[0].count*line+4*pad+line<=maxH)
  function start(){p={lines:[],bands:[],scale,from,to};pages.push(p);y=0}
  function add(i,offset,count){
   const h=count*line+2*pad,inv=i===0&&opt.header
   p.bands.push({x:margin,y:margin+y*scale,w:sum*stretch*scale,h:h*scale,inv,odd:i%2})
   let x=0;data[i].cells.forEach((cell,j)=>{
    cell.slice(offset,offset+count).forEach((t,k)=>{if(t)p.lines.push({t,x:margin+(x+pad)*scale,y:margin+(y+pad+k*line)*scale,w:(cols[j]-pad*2)*scale,s:s*scale,inv})});x+=cols[j]
   });y+=h;if(!inv||rows.length===1){p.first??=i+1;p.last=i+1}
  }
  start()
  data.forEach(({count},i)=>{
   let offset=0
   while(offset<count){
    let room=Math.floor((maxH-y-2*pad+.0001)/line)
    if(y&&(room<1||(room<count-offset&&p.first))){start();if(repeat&&i)add(0,0,data[0].count);continue}
    const take=Math.min(count-offset,Math.max(1,room));add(i,offset,take);offset+=take
   }
  })
 }
}
