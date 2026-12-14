let py=null;
async function boot(urls,pkg){let last;for(const u of urls){try{importScripts(u+"pyodide.js");py=await loadPyodide(pkg?{indexURL:u,packageBaseUrl:pkg}:{indexURL:u});return u}catch(e){last=e}}throw last}
self.onmessage=async e=>{const m=e.data;
 if(m.type==="init"){try{const u=await boot(m.urls,m.pkg);postMessage({type:"ready",url:u})}catch(err){postMessage({type:"fail",error:String(err&&err.message||err)})}return}
 if(m.type==="run"){let out="";const w=s=>{out+=s+"\n"};py.setStdout({batched:w});py.setStderr({batched:w});
  const lines=m.stdin==null?[]:String(m.stdin).split("\n");let i=0;py.setStdin({stdin:()=>i<lines.length?lines[i++]:null});
  let err=null;const ns=py.globals.get("dict")();
  try{try{await py.loadPackagesFromImports(m.code)}catch(x){}await py.runPythonAsync(m.code,{globals:ns})}catch(x){err=String(x&&x.message||x)}
  const vars={};for(const v of (m.vars||[])){try{vars[v]=py.runPython("repr("+v+")",{globals:ns})}catch(x){vars[v]=null}}
  try{ns.destroy()}catch(x){}
  postMessage({type:"done",id:m.id,out,err,vars})}};