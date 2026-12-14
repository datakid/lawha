function isRTL(t){return input.dir==='rtl'||input.dir==='auto'&&/^[^\p{L}]*[\u0590-\u08ff]/u.test(t)}
function inlineRuns(text){
 const parts=text.split(/\*\*([^*\n]+)\*\*/g)
 return parts.map((text,i)=>({text,bold:!!(i%2)})).filter(r=>r.text)
}
function richWrap(raw,width,size,serif){
 const runs=inlineRuns(raw)
 if(!runs.some(r=>r.bold))return wrap(raw,width,size,serif).map(t=>({t}))
 let source='',weights=[]
 for(const run of runs){for(const c of run.text.split('')){
  if(/\s/.test(c)&&(!source||source.endsWith(' ')))continue
  source+=/\s/.test(c)?' ':c;weights.push(run.bold)
 }}
 let offset=0
 return wrap(source,width*.93,size,serif).map(t=>{
  if(source[offset]===' ')offset++
  let spans=[]
  for(const char of t){const bold=weights[offset];offset+=char.length;if(spans.at(-1)?.bold===bold)spans.at(-1).text+=char;else spans.push({bold,text:char})}
  return {t,runs:spans}
 })
}
function applyEdit(a,b,value,start,end){
 input.focus();input.setSelectionRange(a,b)
 if(!document.execCommand('insertText',false,value)){input.setRangeText(value,a,b,'end');changed()}
 input.setSelectionRange(start,end);show(cursorPage())
}
function markLines(type){
 let text=input.value,s=input.selectionStart,e=input.selectionEnd
 const a=text.slice(0,s).lastIndexOf('\n')+1
 if(e>s&&text[e-1]==='\n')e--
 let b=text.indexOf('\n',e);if(b===-1)b=text.length
 const lines=text.slice(a,b).split('\n'),re={heading:/^#{1,6}\s+/,bullet:/^[-*•]\s+/,number:/^\d+\.\s+/}[type]
 const remove=lines.some(l=>l.trim())&&lines.filter(l=>l.trim()).every(l=>re.test(l))
 let n=0
 const result=lines.map(line=>{
  if(/^\s*(?:-{3,}|\*{3,})\s*$/.test(line)||(!line.trim()&&lines.length>1))return line
  const prefix=remove?'':type==='heading'?'## ':type==='bullet'?'- ':`${++n}. `
  return prefix+line.replace(/^(?:#{1,6}|[-*•]|\d+\.)\s+/,'')
 }).join('\n')
 applyEdit(a,b,result,s===input.selectionEnd?a+result.length:a,a+result.length)
}
if(typeof document!=='undefined'){
$('#bullets').onclick=()=>markLines('bullet')
$('#numbered').onclick=()=>markLines('number')
$('#bold').onclick=()=>{
 const a=input.selectionStart,b=input.selectionEnd,t=input.value,selected=t.slice(a,b)
 if(a>=2&&t.slice(a-2,a)==='**'&&t.slice(b,b+2)==='**')return applyEdit(a-2,b+2,selected,a-2,b-2)
 if(a===b)return applyEdit(a,b,'**bold**',a+2,a+6)
 const value=selected.split('\n').map(line=>{
  if(!line.trim()||/^\s*(?:-{3,}|\*{3,})\s*$/.test(line))return line
  return line.replace(/^(\s*(?:(?:#{1,6}|[-*•]|\d+\.)\s+)?)(.+?)(\s*)$/,(_,prefix,body,end)=>prefix+(/^\*\*[^*]+\*\*$/.test(body)?body.slice(2,-2):'**'+body+'**')+end)
 }).join('\n')
 applyEdit(a,b,value,a,a+value.length)
}
input.addEventListener('keydown',e=>{if(mode!==1&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='b'){e.preventDefault();$('#bold').click()}})
$('#direction').onclick=()=>{
 input.dir={auto:'ltr',ltr:'rtl',rtl:'auto'}[input.dir]
 const label=input.dir==='auto'?'Auto':input.dir.toUpperCase()
 $('#direction small').textContent=label;$('#direction').title='Text direction: '+label
 render();input.focus()
}
}
const clean=t=>t.trim().replace(/^#{1,6}\s+/,'').replace(/^[-*]\s+/,'• ')
