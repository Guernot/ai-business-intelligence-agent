'use strict';
const BI=require('../web/engine.js');
const schema={type:'object',properties:{
 intent:{type:'string',enum:BI.TOPICS},region:{type:'string',enum:BI.REGIONS},product:{type:'string',enum:BI.PRODUCTS},
 period:{type:'string',enum:Object.keys(BI.PERIODS)},groupBy:{type:'string',enum:['total','region','product','month','stage','detail','customer']},lang:{type:'string',enum:['en','fr']}
},required:['intent','region','product','period','groupBy','lang'],additionalProperties:false};
const tools=[
 {type:'function',name:'run_analysis',description:'Request a bounded read-only analysis over the fictional BI warehouse.',strict:true,parameters:schema},
 {type:'function',name:'need_clarification',description:'Use if request is ambiguous, unsafe, unsupported, or requests facts outside the data.',strict:true,parameters:{type:'object',properties:{reason:{type:'string',enum:['ambiguous','unsupported','unsafe']}},required:['reason'],additionalProperties:false}}
];
const instructions='You are a query planner, not a source of data. Select exactly one function. Never provide SQL or financial facts. Synthetic data Jan-Nov 2026 actual, comparable 2025 and Dec forecast. Supported regions and products are the enumerated values; never map an unsupported country to a region. All regions/products unless explicitly scoped or explicit follow-up. This is point-in-time as of 2026-11-30. Revenue and bookings differ. No unsupported dates, account lookup, seller info, causal inference, real external facts or write operations. scorecard: total/region/product and closed period. variance: region/product and closed period. trend: month and closed period. forecast: FY with total/region/product. pipeline: Snapshot with stage/region/product; returns gross, weighted and Dec gap coverage. risks: Snapshot+detail for overdue/stale/slips. customers: customer and closed period, closed-won bookings only. brief: total and closed period, orchestrated scorecard/drivers/FY forecast/snapshot pipeline/risks. Closed periods YTD,Q1,Q2,Q3,Q4-to-date,September,October,November. For explicit follow-up only use previous plan if applicable. Respond with one tool call only. Use need_clarification for unsupported or ambiguous questions. Language: use question language unless explicit preference.';
const clarify=(reason,lang)=>lang==='fr'?({ambiguous:'Précise le périmètre de la question.',unsupported:'Cette analyse est hors du catalogue.',unsafe:'Les actions d’écriture et SQL libre sont refusées.'}[reason]):({ambiguous:'Please clarify the scope.',unsupported:'This analysis is outside the catalogue.',unsafe:'Raw SQL and write operations are not accepted.'}[reason]);
async function modelPlan({question,previous=null,language='auto',apiKey,model,fetchImpl=fetch}){
 if(!apiKey||!model)throw Error('LLM mode requires server-side OPENAI_API_KEY and OPENAI_MODEL.');
 const baseline=BI.parseQuestion(question,previous,language);
 if(baseline.blocked)return baseline;
 const prior=previous?BI.validate(previous):null;
 const payload={model,store:false,instructions,tools,tool_choice:'required',parallel_tool_calls:false,input:[{role:'user',content:JSON.stringify({question,previous:prior,language})}] ,max_output_tokens:1800};
 const response=await fetchImpl('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error('LLM provider returned HTTP '+response.status+'. No database query was executed.');
 const body=await response.json();
 if(body.status&&body.status!=='completed')throw Error('LLM response incomplete; no analysis executed.');
 const calls=(body.output||[]).filter(x=>x.type==='function_call');
 if(calls.length!==1)throw Error('Expected exactly one bounded function call.');
 const call=calls[0],args=JSON.parse(call.arguments);
 if(call.name==='need_clarification'){
  if(!args||Object.keys(args).length!==1||!['ambiguous','unsupported','unsafe'].includes(args.reason))throw Error('Invalid clarification call.');
  return {clarification:clarify(args.reason,baseline.plan?.lang||language)};
 }
 if(call.name!=='run_analysis')throw Error('Unexpected tool; no query executed.');
 const plan=BI.validate(args);
 // Explicit known scopes/metric are not silently overruled by the model.
 if(baseline.plan&&['intent','region','product','period','groupBy','lang'].some(k=>baseline.plan[k]!==plan[k]))return {clarification:plan.lang==='fr'?'Le plan IA diffère du plan déterministe. Reformule la question pour confirmer le périmètre.':'The model plan disagreed with the deterministic interpretation. Rephrase to confirm scope.'};
 if(language!=='auto'&&plan.lang!==language)throw Error('Model did not respect requested response language.');
 return {plan};
}
module.exports={modelPlan,tools};
