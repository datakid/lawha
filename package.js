importScripts('lib/zip.js','layout.js','editor.js','export.js')
let mode,rows,input,theme,palettes
self.onmessage=async({data})=>{
 try{
  ;({mode,rows,input,theme,palettes,opt,paperW,paperH,margin}=data)
  const blob=await (data.open?openFile():officeFile())
  postMessage({blob})
 }catch(e){postMessage({error:e instanceof RangeError?e.message:'Packaging failed. Try a smaller file.'})}
}
