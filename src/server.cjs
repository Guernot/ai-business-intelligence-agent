'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const BI=require('../web/engine.js'),{createWarehouse,runSQL}=require('./warehouse.cjs'),{modelPlan}=require('./planner.cjs');
const web=path.join(__dirname,'../web'),allow={'/':'index.html','/index.html':'index.html','/data.js':'data.js','/engine.js':'engine.js','/app.js':'app.js','/styles.css':'styles.css'};
function createServer({db=createWarehouse(),enableLLM=false,apiKey='',model='',fetchImpl=fetch}={}){
 const llmReady=Boolean(enableLLM&&apiKey&&model);
 const server=http.createServer(async(req,res)=>{
  const send=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(obj));};
  try{
   const host=req.headers.host||'';
   if(!/^(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(host))return send(403,{error:'Loopback host only.'});
   if(req.headers.origin&&req.headers.origin!=='http://'+host)return send(403,{error:'Cross-origin request blocked.'});
   const url=new URL(req.url,'http://'+host),route=url.pathname;
   if(req.method==='GET'&&route==='/api/status')return send(200,{mode:'local_sql',llmReady,synthetic:true,asOf:'2026-11-30'});
   if(req.method==='GET'&&Object.hasOwn(allow,route)){
    const file=allow[route],ext=path.extname(file),mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[ext];res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});return res.end(fs.readFileSync(path.join(web,file)));
   }
   if(req.method!=='POST'||route!=='/api/ask')return send(404,{error:'No such route.'});
   if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json'))return send(415,{error:'JSON required.'});
   const chunks=[];let length=0;
   for await(const b of req){length+=b.length;if(length>8192){return send(413,{error:'Payload too large.'});}chunks.push(b);}
   const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['question','previous','mode','consent','language'].includes(k)))return send(400,{error:'Invalid request envelope.'});
   const {question,previous=null,mode='rules',consent=false,language='auto'}=body;
   if(typeof question!=='string'||!question.trim()||question.length>500||!['rules','llm'].includes(mode)||!['auto','en','fr'].includes(language))return send(400,{error:'Invalid question, mode or language.'});
   if(previous)BI.validate(previous);
   let planned;
   if(mode==='llm'){
    if(!llmReady)return send(409,{error:'Optional LLM is not configured.'});
    if(consent!==true)return send(400,{error:'Explicit per-question consent is required.'});
    planned=await modelPlan({question,previous,language,apiKey,model,fetchImpl});
   }else planned=BI.parseQuestion(question,previous,language);
   if(!planned.plan)return send(200,{clarification:planned.clarification,mode:mode==='llm'?'local_llm_sql':'local_rules_sql'});
   const report=runSQL(db,planned.plan,mode==='llm'?'local_llm_sql':'local_rules_sql');return send(200,{report});
  }catch(e){if(!res.headersSent)send(400,{error:e.message});}
 });
 server.on('close',()=>db.close());return server;
}
if(require.main===module){
 const port=Number(process.env.PORT||8770);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port.');
 const enableLLM=process.env.ENABLE_LLM==='1',model=process.env.OPENAI_MODEL||'';
 createServer({enableLLM,apiKey:process.env.OPENAI_API_KEY||'',model}).listen(port,'127.0.0.1',()=>console.log('BI agent, synthetic + read-only SQLite: http://127.0.0.1:'+port+'/'));
}
module.exports={createServer};
