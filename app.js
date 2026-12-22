(()=>{
'use strict';
const E=BI,data=makeBusinessData(),$=id=>document.getElementById(id);
const esc=x=>String(x??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prompts=[
 ['▤','Executive management brief','Give me an executive summary for YTD'],
 ['◫','Revenue vs plan','Show revenue vs plan by region YTD'],
 ['↘','Variance drivers','Which products drive the revenue variance?'],
 ['≋','Monthly trend','Show monthly revenue trend'],
 ['◷','Full-year forecast','What is the full-year forecast?'],
 ['⇄','Pipeline coverage','Show December pipeline coverage by stage'],
 ['⚑','Risk queue','Which opportunities are at risk?'],
 ['◆','Account concentration','Show top customers by bookings'],
 ['FR','Question en français','Pourquoi le chiffre d’affaires est-il sous le plan en France ?']
];
const titles={scorecard:'Performance scorecard',variance:'Variance drivers',trend:'Monthly trend',forecast:'Full-year latest estimate',pipeline:'Pipeline & coverage',risks:'Deal risk review',customers:'Customer bookings',brief:'Management brief'};
const colNames={label:'Scope / record',sourceCount:'Source rows',revenue:'Revenue',planRevenue:'Plan revenue',priorRevenue:'Prior-year revenue',revenueGap:'Revenue Δ',profit:'Operating profit',planProfit:'Plan profit',profitGap:'Profit Δ',margin:'Margin',bookings:'Bookings',planBookings:'Plan bookings',bookingsGap:'Bookings Δ',cogs:'COGS',planCogs:'Plan COGS',opex:'Opex',planOpex:'Plan opex',priorBookings:'Prior bookings',actualRevenue:'YTD revenue',remainingRevenue:'Dec revenue forecast',latestRevenue:'FY revenue estimate',actualBookings:'YTD bookings',remainingBookings:'Dec bookings forecast',latestBookings:'FY bookings estimate',actualProfit:'YTD profit',remainingProfit:'Dec profit forecast',latestProfit:'FY profit estimate',gross:'Gross amount',weighted:'Weighted amount',decemberGross:'Dec gross',decemberWeighted:'Dec weighted',overdue:'Overdue',stale:'Stale',account:'Account',region:'Region',product:'Product',stage:'Stage',closeDate:'Close date',lastActivity:'Last activity',slips:'Slips'};
let entries=[],active=-1,previous=null,selectedQ=0,allRows=false,local=false,llmReady=false,busy=false;
const report=()=>entries[active]?.report;
const compact=c=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',notation:'compact',maximumFractionDigits:2}).format(c/100);
function updateMode(){ $('mode-status').innerHTML='<i></i>'+(local?'Local SQL · read-only SQLite':'Browser demo · rule-based');$('mode-label').hidden=!llmReady; $('consent-box').hidden=!llmReady||$('mode').value!=='llm'; }
function context(){ $('context').textContent=previous?'Follow-up context: '+previous.region+' · '+previous.product+' · '+previous.period+' · '+titles[previous.intent]:'New analysis · no prior scope';}
function history(){ $('history').innerHTML=entries.length?entries.map((a,i)=>({a,i})).reverse().map(({a,i})=>'<button class="'+(i===active?'active':'')+'" data-history="'+i+'" title="'+esc(a.question)+'">'+esc(a.question)+'</button>').join(''):'<p>No previous questions.</p>';document.querySelectorAll('[data-history]').forEach(b=>b.addEventListener('click',()=>{active=Number(b.dataset.history);previous=entries[active].report?.plan||entries[active].context||null;selectedQ=0;allRows=false;context();render();}));}
const bind=(id,event,fn)=>{const el=$(id);if(el)el.addEventListener(event,fn);};
function panel(title,sub,body,action=''){return '<section class="panel"><div class="panel-head"><div><h2>'+esc(title)+'</h2><p class="sub">'+esc(sub)+'</p></div>'+action+'</div>'+body+'</section>';}
function download(filename,content,type='application/json'){const blob=new Blob([content],{type}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function csv(rows){if(!rows.length)return '';const keys=Object.keys(rows[0]);const cell=x=>{if(typeof x==='number')return String(x);let s=String(x??'');if(/^\s*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};return [keys.join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\r\n')+'\r\n';}
function columns(q){const i=q.plan.intent;if(['scorecard','variance','trend'].includes(i))return ['label','revenue','planRevenue','revenueGap','priorRevenue','profit','planProfit','profitGap','margin','bookings','planBookings','bookingsGap','sourceCount'];if(i==='forecast')return ['label','actualRevenue','remainingRevenue','latestRevenue','planRevenue','revenueGap','latestBookings','planBookings','bookingsGap','latestProfit','planProfit','profitGap','sourceCount'];if(i==='pipeline')return ['label','sourceCount','gross','weighted','decemberGross','decemberWeighted','overdue'];if(i==='risks')return ['label','account','region','stage','gross','weighted','closeDate','lastActivity','slips','overdue','stale'];return ['label','bookings','sourceCount'];}
const nonMoney=new Set(['sourceCount','overdue','stale','slips','margin','probability']);
function formatCell(k,v,lang){if(k==='margin')return E.perc(v,lang);return typeof v==='number'&&!nonMoney.has(k)?E.fmt(v,lang):typeof v==='number'?String(v):String(v??'—');}
function table(q,lang){
 const cols=columns(q),rows=allRows?q.rows:q.rows.slice(0,12);
 if(!rows.length)return '<p class="sub">No matching rows in this scope.</p>';
 return '<div class="table-wrap"><table><thead><tr>'+cols.map(k=>'<th>'+esc(colNames[k]||k)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cols.map(k=>'<td class="'+(k.endsWith('Gap')?(r[k]<0?'neg':r[k]>0?'pos':''):'')+'">'+esc(formatCell(k,r[k],lang))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><div class="table-note"><span>'+rows.length+' of '+q.rows.length+' result rows · exact cents in CSV</span>'+(q.rows.length>12?'<button class="secondary" id="show-rows">'+(allRows?'Show first 12':'Show all rows')+'</button>':'')+'</div>';
}
function chart(q){
 const i=q.plan.intent;let fields,labels;
 if(['scorecard','variance','trend'].includes(i)){fields=['revenue','planRevenue'];labels=['Actual revenue','Plan revenue'];}
 else if(i==='forecast'){fields=['latestRevenue','planRevenue'];labels=['FY revenue estimate','FY revenue plan'];}
 else if(i==='pipeline'){fields=['gross','weighted'];labels=['Gross pipeline','Weighted pipeline'];}
 else if(i==='risks'){fields=['gross','weighted'];labels=['Gross exposure','Weighted exposure'];}
 else{fields=['bookings'];labels=['Bookings'];}
 const rows=q.rows.slice(0,q.plan.groupBy==='month'?12:8),max=Math.max(1,...rows.flatMap(r=>fields.map(f=>Math.max(0,r[f]||0))));
 if(!rows.length)return '';
 return '<div class="chart"><div class="chart-legend">'+labels.map(l=>'<span>'+esc(l)+'</span>').join('')+'</div>'+rows.map(r=>'<div class="bar-group"><span>'+esc(r.label)+'</span><div class="bar-pair">'+fields.map((f,j)=>'<div class="bar-line"><div class="bar-track" role="img" aria-label="'+esc(labels[j]+': '+E.fmt(r[f],q.plan.lang))+'"><div class="bar-fill '+(j?'second':'')+'" style="width:'+Math.max(0,100*(r[f]||0)/max)+'%"></div></div><span class="bar-value">'+esc(compact(r[f]||0))+'</span></div>').join('')+'</div></div>').join('')+'</div>';
}
function render(){
 history();const a=entries[active],r=a?.report;
 if(!a){$('result').innerHTML='<section class="panel empty"><h2>Start with a business question</h2><p>Ask about Finance KPIs, variance, forecasts, sales pipeline or customer bookings. Try a follow-up such as “And in France?” to narrow the analysis.</p><div class="starter"><button class="secondary" data-start="0">Management brief</button><button class="secondary" data-start="4">Annual forecast</button><button class="secondary" data-start="8">Question en français</button></div></section>';$('evidence').innerHTML=panel('Warehouse','Point-in-time synthetic dataset','<ul class="proof-list"><li><i>✓</i> 192 finance month / region / product rows</li><li><i>✓</i> 704 closed-won booking lines</li><li><i>✓</i> 288 open opportunities</li><li><i>✓</i> 64 fictional accounts</li><li><i>✓</i> Closed months January–November 2026</li></ul>');document.querySelectorAll('[data-start]').forEach(b=>b.addEventListener('click',()=>send(prompts[Number(b.dataset.start)][2])));return;}
 if(!r){$('result').innerHTML='<section class="panel clarification"><div class="answer-label">CLARIFICATION REQUIRED</div><h2 class="question-text">'+esc(a.question)+'</h2><p class="sub" style="font-size:14px">'+esc(a.clarification)+'</p><button class="secondary" id="try-example">Try a supported question</button></section>';$('evidence').innerHTML=panel('No query executed','The agent did not map this question to a verified analysis.','<p class="sub">Choose a prompt or reformulate the scope. No SQL or result was fabricated.</p>');bind('try-example','click',()=>send(prompts[1][2]));return;}
 const q=r.queries[Math.min(selectedQ,r.queries.length-1)],srcCount=q.rows.reduce((s,x)=>s+x.sourceCount,0);
 const modeName=r.mode==='browser_rules'?'Browser calculation · SQL preview':r.mode==='local_llm_sql'?'LLM planner · executed SQLite':'Rule planner · executed SQLite';
 const cards='<div class="grid4">'+r.cards.map(c=>'<article class="metric"><div class="label">'+esc(c.label)+'</div><strong>'+esc(c.value)+'</strong><small>'+esc(c.detail)+'</small></article>').join('')+'</div>';
 const insights=r.insights.map(x=>'<div class="insight"><button class="ref" data-ref="'+esc(x.source.split(' + ')[0])+'">'+esc(x.source)+'</button><p>'+esc(x.text)+'</p></div>').join('');
 const tabs='<div class="tabs" aria-label="Evidence queries">'+r.queries.map((x,i)=>'<button class="tab '+(selectedQ===i?'active':'')+'" data-query="'+i+'">'+esc(x.id+' · '+titles[x.plan.intent])+'</button>').join('')+'</div>';
 $('result').innerHTML='<section class="panel"><div class="answer-label">ANALYSIS RESULT</div><div class="panel-head"><div><h2 class="question-text">'+esc(a.question)+'</h2><div class="scope">'+[r.plan.region,r.plan.product,r.plan.period,modeName].map(x=>'<span class="chip">'+esc(x)+'</span>').join('')+'</div></div><button class="secondary" id="export-report">Export JSON</button></div>'+cards+'<h3>'+ (r.plan.lang==='fr'?'Constats chiffrés':'Evidence-backed findings')+'</h3>'+insights+'<h3 style="margin-top:17px">'+(r.plan.lang==='fr'?'Actions recommandées':'Recommended review actions')+'</h3><ul class="actions">'+r.actions.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></section>'+panel('Data explorer','Select a query to inspect chart and underlying result rows.',tabs+chart(q)+table(q,r.plan.lang),'<button class="secondary" id="export-csv">Export CSV</button>');
 const planRows=Object.entries(q.plan).map(([k,v])=>'<div class="plan-row"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('');
 $('evidence').innerHTML=panel('Evidence trace',modeName,'<div class="query-meta"><b>'+esc(q.id+' · '+titles[q.plan.intent])+'</b><p>Table: '+esc(q.table)+'<br>'+srcCount+' matched source rows → '+q.rows.length+' result rows</p></div>'+planRows+'<h3 style="margin-top:14px">'+(q.executed?'Executed SQL':'SQL preview (not executed here)')+'</h3><pre class="sql">'+esc(q.sql)+'</pre><h3>Bound parameters</h3><pre class="params">'+esc(JSON.stringify(q.params,null,2))+'</pre><div class="button-row"><button class="secondary" id="export-query">Export query JSON</button></div>')+panel('Analysis guardrails','Fixed semantic catalogue and explicit assumptions.','<ul class="proof-list"><li><i>✓</i> No arbitrary SQL or database writes</li><li><i>✓</i> Bookings distinct from recognised revenue</li><li><i>✓</i> All amounts from deterministic aggregates</li><li><i>✓</i> Variance arithmetic is not causality</li><li><i>✓</i> No external model call in public demo</li></ul><p class="sub"><a href="https://github.com/Guernot/ai-business-intelligence-agent/blob/main/docs/methodology.md">Read metric catalogue ↗</a></p>');
 document.querySelectorAll('[data-query]').forEach(b=>b.addEventListener('click',()=>{selectedQ=Number(b.dataset.query);allRows=false;render();}));
 document.querySelectorAll('[data-ref]').forEach(b=>b.addEventListener('click',()=>{const i=r.queries.findIndex(q=>q.id===b.dataset.ref);if(i!==-1){selectedQ=i;allRows=false;render();}}));
 bind('show-rows','click',()=>{allRows=!allRows;render();});
 bind('export-report','click',()=>download('bi-analysis.json',JSON.stringify(r,null,2)));
 bind('export-csv','click',()=>download('bi-'+q.id+'-'+q.plan.intent+'.csv',csv(q.rows),'text/csv;charset=utf-8'));
 bind('export-query','click',()=>download('bi-evidence-'+q.id+'.json',JSON.stringify(q,null,2)));
}
async function send(question){
 if(busy)return;const text=String(question||'').trim();if(!text)return;if(text.length>500){$('status').textContent='Question must be at most 500 characters.';return;}
 const mode=llmReady?$('mode').value:'rules',consent=$('consent').checked,language=$('language').value,prior=previous;
 if(mode==='llm'&&!consent){$('status').textContent='Confirm per-question consent before using the model.';return;}
 busy=true;$('ask').disabled=true;$('status').textContent='Analysing question…';$('question').value=text;$('consent').checked=false;
 try{
  let answer;
  if(local){const response=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:text,previous:prior,mode,consent,language})});const payload=await response.json();if(!response.ok)throw Error(payload.error||'Analysis failed.');answer=payload;}
  else{const parsed=E.parseQuestion(text,prior,language);answer=parsed.plan?{report:E.runMemory(data,parsed.plan)}:{clarification:parsed.clarification};}
  entries.push({question:text,context:prior,...answer});if(entries.length>20)entries.shift();active=entries.length-1;previous=answer.report?.plan||prior;selectedQ=0;allRows=false;$('question').value='';$('status').textContent=answer.report?'Analysis complete · '+answer.report.queries.length+' evidence '+(answer.report.queries.length===1?'query':'queries'):'Clarification required · no query run';context();render();
 }catch(err){$('status').textContent='Analysis stopped: '+err.message;}
 finally{busy=false;$('ask').disabled=false;}
}
$('prompts').innerHTML=prompts.map((p,i)=>'<button data-prompt="'+i+'"><span>'+esc(p[0])+'</span>'+esc(p[1])+'</button>').join('');
document.querySelectorAll('[data-prompt]').forEach(b=>b.addEventListener('click',()=>send(prompts[Number(b.dataset.prompt)][2])));
$('question-form').addEventListener('submit',e=>{e.preventDefault();send($('question').value);});
$('question').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send($('question').value);}});
$('new').addEventListener('click',()=>{if(busy)return;active=-1;previous=null;selectedQ=0;allRows=false;$('question').value='';$('status').textContent='';context();render();$('question').focus();});
$('mode').addEventListener('change',updateMode);
async function init(){if(['127.0.0.1','localhost'].includes(location.hostname)){try{const x=await fetch('/api/status',{cache:'no-store'});if(x.ok){const s=await x.json();local=s.mode==='local_sql';llmReady=!!s.llmReady;}}catch{}}updateMode();context();render();await send(prompts[1][2]);}
init();
})();
