const name='lawha-live-1',assets=['index.html','style.css','app.js','layout.js','print.js','editor.js','pages.js','live.js','ui.js','export.js','office.js','convert.js','package.js','frame.html','mark.svg','lib/ui.woff2','lib/arimo.woff2','lib/tinos.woff2','lib/tinos-bold.woff2','lib/pptx.js','lib/zip.js','lib/pdf.js','lib/xlsx.js','lib/xml.mjs','lib/reader.mjs','lib/pdf.worker.min.mjs','lib/purify.js','lib/capture.js','lib/slides.js','lib/docx.js'].map(path=>new URL(path,self.registration.scope).href)
self.addEventListener('install',event=>event.waitUntil(caches.open(name).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('lawha-')&&key!==name).map(key=>caches.delete(key)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);url.search=''
 const key=url.href===self.registration.scope?assets[0]:url.href
 if(event.request.method!=='GET'||!assets.includes(key))return
 event.respondWith(fetch(event.request).then(response=>{if(!response.ok)throw Error();return response}).catch(()=>caches.open(name).then(c=>c.match(key))))
})
