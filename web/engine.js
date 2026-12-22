/* Shared, bounded analysis planner and semantic layer. No model-generated SQL. */
function createBI(){
 const REGIONS=['All regions','France','Benelux','DACH','Nordics'], PRODUCTS=['All products','Market Insights','Data Platform','Advisory','Consumer Analytics'];
 const PERIODS={YTD:[1,11],'Q1':[1,3],'Q2':[4,6],'Q3':[7,9],'Q4-to-date':[10,11],November:[11,11],October:[10,10],September:[9,9],FY:[1,12],Snapshot:[1,11]};
 const TOPICS=['scorecard','variance','trend','forecast','pipeline','risks','customers','brief'];
 const INTENT_GROUP={scorecard:['total','region','product'],variance:['region','product'],trend:['month'],forecast:['total','region','product'],pipeline:['stage','region','product'],risks:['detail'],customers:['customer'],brief:['total']};
 const DEFAULT_GROUP={scorecard:'total',variance:'region',trend:'month',forecast:'total',pipeline:'stage',risks:'detail',customers:'customer',brief:'total'};
 const sourceTables={scorecard:'finance',variance:'finance',trend:'finance',forecast:'finance',pipeline:'opportunity',risks:'opportunity',customers:'booking'};
 const MONEY_FIELDS=['revenue','planRevenue','priorRevenue','cogs','planCogs','opex','planOpex','bookings','planBookings','priorBookings'];
 const srcFields=['revenue_cents','plan_revenue_cents','prior_revenue_cents','cogs_cents','plan_cogs_cents','opex_cents','plan_opex_cents','bookings_cents','plan_bookings_cents','prior_bookings_cents'];
 const asOf='2026-11-30', nextMonth='2026-12-01', yearEnd='2026-12-31', staleBefore='2026-10-31';
 const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 function validate(plan){
  if(!plan||typeof plan!=='object'||Array.isArray(plan))throw Error('Missing typed analysis plan.');
  const keys=['intent','region','product','period','groupBy','lang'];
  if(Object.keys(plan).length!==keys.length||!keys.every(k=>own(plan,k)))throw Error('Unexpected plan fields.');
  if(!TOPICS.includes(plan.intent)||!REGIONS.includes(plan.region)||!PRODUCTS.includes(plan.product)||!own(PERIODS,plan.period)||!INTENT_GROUP[plan.intent].includes(plan.groupBy)||!['en','fr'].includes(plan.lang))throw Error('Unsupported analysis plan.');
  if(plan.intent==='forecast'&&plan.period!=='FY')throw Error('Forecast covers full year 2026.');
  if(['pipeline','risks'].includes(plan.intent)&&plan.period!=='Snapshot')throw Error('Pipeline is point-in-time.');
  if(!['forecast','pipeline','risks'].includes(plan.intent)&&['FY','Snapshot'].includes(plan.period))throw Error('Closed months only (January–November 2026).');
  return {...plan};
 }
 function parseQuestion(question,previous=null,language='auto'){
  const q=normalize(question);
  if(!q||q.length>500)return {clarification:'Enter a question of 1–500 characters.'};
  const lang=language==='fr'||language==='en'?language:/\b(quel|quelle|quels|quelles|montre|compare|comparaison|analyse|chiffre|affaires|marge|pourquoi|ecart|prevision|risque|risques|client|clients|ventes|synthese|bilan|en france|et en|par region|par produit|novembre|octobre|septembre|sur|commandes|donn[eé]es)\b/.test(q)?'fr':'en';
  const clarify=(en,fr,blocked=true)=>({clarification:lang==='fr'?fr:en,blocked});
  if(/\b(drop|delete|insert|update|alter|truncate|attach|pragma|create\s+table|grant|revoke|password|secret|api key|ignore.*instruction|supprime|efface|modifie la base|ecris dans|execute.*sql|select\s+.+\s+from)\b/.test(q))return clarify('Only read-only business questions are supported. Raw SQL and write requests are not accepted.','Seules les questions métier en lecture sont autorisées. Le SQL libre et les écritures sont refusés.');
  if(/\b(202[0-4]|202[7-9]|20[3-9]\d|2025)\b/.test(q)&&!(/2025/.test(q)&&/\b(vs|versus|compare|compar|prior|year|n-1|an dernier|precedent|precedente)\b/.test(q)&&!/\b(202[0-4]|202[7-9]|20[3-9]\d)\b/.test(q)))return clarify('The dataset covers 2026 through November and comparable 2025 values only.','La base couvre 2026 jusqu’à novembre, avec des comparatifs 2025 uniquement.');
  // Do not silently map unsupported granular time scopes to the YTD total.
  if(/\b(january|february|march|april|may|june|july|august|janvier|fevrier|mars|avril|mai|juin|juillet|aout|week|weekly|semaine|yesterday|hier|today|aujourd.hui)\b/.test(q))return clarify('Supported scopes: YTD, Q1–Q4 to date, September, October, November, FY forecast and snapshot.','Périmètres disponibles : YTD, T1–T4 à date, septembre, octobre, novembre, prévision annuelle et snapshot.');
  if(/\b(by seller|by rep|by owner|by salesperson|by employee|by country|by city|par commercial|par vendeur|par pays|par ville|par personne|par equipe)\b/.test(q))return clarify('This demo does not include individual seller, country or city performance.','La démo ne comporte pas de performance individuelle, par pays ou ville.');
  if(/\b(december|decembre)\b/.test(q)&&!/\b(forecast|pipeline|coverage|prevision|couverture|latest estimate|risks?|risques?)\b/.test(q))return clarify('December is not closed; use the full-year forecast or December pipeline coverage.','Décembre n’est pas clôturé ; utilise la prévision annuelle ou la couverture du pipeline de décembre.');
  let old=null;try{if(previous)old=validate(previous);}catch{}
  const rr=[['France',/\bfrance\b/],['Benelux',/\bbenelux\b/],['DACH',/\bdach\b/],['Nordics',/\b(nordics|nordique[s]?|scandinavi[ae])\b/]].filter(x=>x[1].test(q));
  const pp=[['Market Insights',/\b(market insights|market insight|etudes de marche)\b/],['Data Platform',/\b(data platform|plateforme de donnees)\b/],['Advisory',/\b(advisory|conseil)\b/],['Consumer Analytics',/\b(consumer analytics|analyse consommateurs)\b/]].filter(x=>x[1].test(q));
  if(rr.length>1||pp.length>1)return clarify('Select one region/product or all; use “by region” or “by product” for comparison.','Choisis une région/un produit, ou tous ; utilise « par région » ou « par produit » pour comparer.');
  if(/\b(uk|usa|united states|africa|afrique|senegal|benin|cote d.ivoire|asia|asie|germany|allemagne|spain|espagne|belgium|belgique|netherlands|pays.bas|sweden|suede|italy|italie|paris|london|londres|brazil|bresil|canada)\b/.test(q))return clarify('The demonstration supports France, Benelux, DACH and Nordics, not country/city subdivisions.','La démo couvre France, Benelux, DACH et pays nordiques, sans détail pays/ville supplémentaire.');
  const periodMatches=[['Q1',/\b(q1|t1|first quarter|premier trimestre)\b/],['Q2',/\b(q2|t2|second quarter|deuxieme trimestre)\b/],['Q3',/\b(q3|t3|third quarter|troisieme trimestre)\b/],['Q4-to-date',/\b(q4|t4|fourth quarter|quatrieme trimestre)\b/],['November',/\b(november|novembre)\b/],['October',/\b(october|octobre)\b/],['September',/\b(september|septembre)\b/],['YTD',/\b(ytd|year to date|jan[- ]nov|a date|cumul)\b/]].filter(x=>x[1].test(q));
  if(periodMatches.length>1)return clarify('Choose a single reporting period.','Choisis une seule période.');
  const gp=/\b(by product|per product|par produit|product breakdown|which products|quels produits)\b/.test(q)?'product':/\b(by region|per region|par region|regional breakdown|which regions|quelles regions)\b/.test(q)?'region':null;
  let intent=null;
  if(/\b(management brief|executive summary|board brief|weekly brief|synthese|bilan global|note de synthese|management report)\b/.test(q))intent='brief';
  else if(/\b(top (?:[0-9]+ )?(customers|accounts|clients)|best (customers|clients)|clients principaux|meilleurs clients|classement clients|customer concentration|bookings by (customer|account)|commandes par client|concentration (clients|clientele))\b/.test(q))intent='customers';
  else if(/\b(overdue|stale|slippage|slipped|at risk|risk queue|risky deals|risques?|opportunites? a risque|en retard|obsoletes?)\b/.test(q))intent='risks';
  else if(/\b(pipeline|coverage|couverture|forecast categor|commit|upside|opportunites?)\b/.test(q))intent='pipeline';
  else if(/\b(forecast|latest estimate|year.end|full.year|fy|prevision[s]?|atterrissage|fin d.annee)\b/.test(q))intent='forecast';
  else if(/\b(trend|monthly|month.by.month|by month|tendance|mensuel|mensuelle|par mois|evolution)\b/.test(q))intent='trend';
  else if(/\b(variance|drivers?|gap|behind plan|underperform|shortfall|why|pourquoi|ecarts?|contributeurs?|sous.performance)\b/.test(q))intent='variance';
  else if(/\b(revenue|bookings|sales|profit|margin|scorecard|kpi[s]?|performance|budget|plan|chiffre d.affaires|ventes|commandes|marge[s]?|resultat|rentabilite)\b/.test(q))intent='scorecard';
  if(/\b(revenue|profit|margin|chiffre d.affaires|marge|resultat)\b/.test(q)&&intent==='customers')return clarify('Customer rankings are by closed-won bookings, not recognised revenue or customer profit.','Le classement clients repose sur les commandes gagnées, pas le CA reconnu ni la marge par client.');
  if(/\b(win rate|win.loss|conversion|quota incentive|commission|headcount|cash flow|cashflow|treasury|tresorerie|bilan comptable|balance sheet|ebitda|tax|impot|taux de conversion|taux de gain|churn|renewal|renouvellement|profit by customer|marge par client)\b/.test(q))return clarify('That metric is outside this demo. Supported: revenue, bookings, operating profit, forecast, pipeline, risk and customer bookings.','Cet indicateur est hors périmètre. Disponibles : CA, commandes, résultat opérationnel, prévision, pipeline, risques et commandes clients.');
  const follow=!!old&&/^(and\b|et\b|what about\b|for\b|pour\b|same\b|meme\b|instead\b|en\b|only\b|just\b|maintenant\b)/.test(q);
  if(!intent&&follow&&(rr.length||pp.length||periodMatches.length||gp||/\b(all regions|toutes les regions|all products|tous les produits)\b/.test(q)))intent=old.intent;
  if(!intent)return clarify('I could not identify a supported business analysis. Try one of the suggested questions.','Je n’ai pas identifié d’analyse métier prise en charge. Essaie une des questions proposées.',false);
  const inherit=follow&&old,region=rr[0]?.[0]||(/\b(all regions|toutes les regions|global)\b/.test(q)?REGIONS[0]:inherit?old.region:REGIONS[0]),product=pp[0]?.[0]||(/\b(all products|tous les produits)\b/.test(q)?PRODUCTS[0]:inherit?old.product:PRODUCTS[0]);
  let period=periodMatches[0]?.[0]||(inherit&&!['FY','Snapshot'].includes(old.period)?old.period:'YTD');
  if(intent==='forecast'||['pipeline','risks'].includes(intent)){
    if(periodMatches.length)return clarify(intent==='forecast'?'Forecast is FY 2026, not a historical period.':'Pipeline and risk use the November 30 snapshot, not a historical period.',intent==='forecast'?'La prévision est annuelle 2026, pas historique.':'Le pipeline et les risques utilisent le snapshot du 30 novembre, pas une période historique.');
    period=intent==='forecast'?'FY':'Snapshot';
  }
  if(/\b(full.year|fy|year.end|annuel|annuelle|fin d.annee)\b/.test(q)&&!['forecast','pipeline','risks','brief'].includes(intent)&&!periodMatches.length)return clarify('Only January–November actuals are closed; use FY forecast.','Seuls les réalisés janvier–novembre sont clôturés ; utilise la prévision annuelle.');
  if(/\b(by stage|par stade|par etape)\b/.test(q)&&intent!=='pipeline')return clarify('Stage breakdown is available for open pipeline only.','Le détail par étape est disponible pour le pipeline ouvert uniquement.');
  const groupBy=gp||(inherit&&INTENT_GROUP[intent].includes(old.groupBy)?old.groupBy:DEFAULT_GROUP[intent]);
  if(!INTENT_GROUP[intent].includes(groupBy))return clarify('This analysis does not support that grouping.','Cette analyse ne prend pas en charge ce regroupement.');
  return {plan:validate({intent,region,product,period,groupBy,lang})};
 }
 const groupExpr={total:"'Total'",region:'region',product:'product',month:"printf('%02d',month)",stage:'stage',customer:'account'};
 function compile(plan){
  const p=validate(plan);
  if(p.intent==='brief')throw Error('Brief is a multi-query orchestration, not a single SQL statement.');
  const period=PERIODS[p.period],params={$region:p.region,$product:p.product};
  const scope="($region = 'All regions' OR region = $region) AND ($product = 'All products' OR product = $product)";
  const group=groupExpr[p.groupBy],selectSum=(field,alias)=>'COALESCE(SUM('+field+'),0) AS '+alias;
  const groupClause=' GROUP BY '+group+' ORDER BY label';
  let sql;
  if(['scorecard','variance','trend'].includes(p.intent)){
    Object.assign(params,{$start:period[0],$end:period[1]});
    sql='SELECT '+group+' AS label, COUNT(*) AS sourceCount, '+srcFields.map((n,i)=>selectSum(n,MONEY_FIELDS[i])).join(', ')+' FROM finance WHERE '+scope+' AND month BETWEEN $start AND $end'+groupClause;
  }else if(p.intent==='forecast'){
    const expressions=[['revenue_cents','actualRevenue'],['forecast_revenue_cents','remainingRevenue'],['plan_revenue_cents','planRevenue'],['bookings_cents','actualBookings'],['forecast_bookings_cents','remainingBookings'],['plan_bookings_cents','planBookings'],['revenue_cents - cogs_cents - opex_cents','actualProfit'],['forecast_revenue_cents - forecast_cogs_cents - forecast_opex_cents','remainingProfit'],['plan_revenue_cents - plan_cogs_cents - plan_opex_cents','planProfit']];
    sql='SELECT '+group+' AS label, COUNT(*) AS sourceCount, '+expressions.map(([n,a])=>selectSum(n,a)).join(', ')+' FROM finance WHERE '+scope+groupClause;
  }else if(p.intent==='pipeline'){
    Object.assign(params,{$next:nextMonth,$end:yearEnd,$asOf:asOf});
    const weighted='CAST((amount_cents * probability + 50) / 100 AS INTEGER)';
    sql='SELECT '+group+' AS label, COUNT(*) AS sourceCount, SUM(amount_cents) AS gross, SUM('+weighted+') AS weighted, SUM(CASE WHEN close_date BETWEEN $next AND $end THEN amount_cents ELSE 0 END) AS decemberGross, SUM(CASE WHEN close_date BETWEEN $next AND $end THEN '+weighted+' ELSE 0 END) AS decemberWeighted, SUM(CASE WHEN close_date < $asOf THEN 1 ELSE 0 END) AS overdue FROM opportunity WHERE '+scope+groupClause;
  }else if(p.intent==='risks'){
    Object.assign(params,{$asOf:asOf,$stale:staleBefore});
    sql='SELECT id AS label, 1 AS sourceCount, account, region, product, stage, amount_cents AS gross, CAST((amount_cents * probability + 50) / 100 AS INTEGER) AS weighted, close_date AS closeDate, last_activity AS lastActivity, slips, CAST(close_date < $asOf AS INTEGER) AS overdue, CAST(last_activity < $stale AS INTEGER) AS stale FROM opportunity WHERE '+scope+' AND (close_date < $asOf OR last_activity < $stale OR slips >= 2) ORDER BY weighted DESC, label';
  }else if(p.intent==='customers'){
    Object.assign(params,{$start:period[0],$end:period[1]});
    sql='SELECT account AS label, COUNT(*) AS sourceCount, SUM(amount_cents) AS bookings FROM booking WHERE '+scope+' AND month BETWEEN $start AND $end GROUP BY account ORDER BY bookings DESC, label';
  }
  return {sql,params,table:sourceTables[p.intent],plan:p};
 }
 const weighted=o=>Math.floor((o.amount_cents*o.probability+50)/100);
 const scopeMatch=(r,p)=>(p.region===REGIONS[0]||r.region===p.region)&&(p.product===PRODUCTS[0]||r.product===p.product);
 const key=(r,g)=>g==='total'?'Total':g==='month'?String(r.month).padStart(2,'0'):g==='customer'?r.account:r[g];
 const sum=(rows,fn)=>rows.reduce((t,r)=>t+(fn(r)||0),0);
 const cmp=(a,b)=>a<b?-1:a>b?1:0;
 function memoryRows(data,plan){
  const p=validate(plan), period=PERIODS[p.period],source=sourceTables[p.intent];
  const relevant=data[source==='opportunity'?'pipeline':source==='booking'?'bookings':'finance'].filter(r=>scopeMatch(r,p)&&(!['scorecard','variance','trend','customers'].includes(p.intent)||r.month>=period[0]&&r.month<=period[1]));
  if(p.intent==='risks')return relevant.filter(o=>o.close_date<asOf||o.last_activity<staleBefore||o.slips>=2).map(o=>({label:o.id,sourceCount:1,account:o.account,region:o.region,product:o.product,stage:o.stage,gross:o.amount_cents,weighted:weighted(o),closeDate:o.close_date,lastActivity:o.last_activity,slips:o.slips,overdue:Number(o.close_date<asOf),stale:Number(o.last_activity<staleBefore)})).sort((a,b)=>b.weighted-a.weighted||cmp(a.label,b.label));
  const groups=new Map();for(const r of relevant){const k=key(r,p.groupBy);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
  const results=[];
  for(const [label,rs] of groups){
   const obj={label,sourceCount:rs.length};
   if(['scorecard','variance','trend'].includes(p.intent))for(let i=0;i<MONEY_FIELDS.length;i++)obj[MONEY_FIELDS[i]]=sum(rs,r=>r[srcFields[i]]);
   if(p.intent==='forecast'){
     const vals={actualRevenue:r=>r.revenue_cents,remainingRevenue:r=>r.forecast_revenue_cents,planRevenue:r=>r.plan_revenue_cents,actualBookings:r=>r.bookings_cents,remainingBookings:r=>r.forecast_bookings_cents,planBookings:r=>r.plan_bookings_cents,actualProfit:r=>r.month<=11?r.revenue_cents-r.cogs_cents-r.opex_cents:0,remainingProfit:r=>r.month===12?r.forecast_revenue_cents-r.forecast_cogs_cents-r.forecast_opex_cents:0,planProfit:r=>r.plan_revenue_cents-r.plan_cogs_cents-r.plan_opex_cents};for(const [k,f] of Object.entries(vals))obj[k]=sum(rs,f);
   }
   if(p.intent==='pipeline'){
    obj.gross=sum(rs,r=>r.amount_cents);obj.weighted=sum(rs,weighted);const dec=rs.filter(r=>r.close_date>=nextMonth&&r.close_date<=yearEnd);
    obj.decemberGross=sum(dec,r=>r.amount_cents);obj.decemberWeighted=sum(dec,weighted);obj.overdue=rs.filter(r=>r.close_date<asOf).length;
   }
   if(p.intent==='customers')obj.bookings=sum(rs,r=>r.amount_cents);
   results.push(obj);
  }
  return results.sort((a,b)=>p.intent==='customers'?b.bookings-a.bookings||cmp(a.label,b.label):cmp(a.label,b.label));
 }
 function subPlans(plan){
   const p=validate(plan);
   if(p.intent==='brief')return [
    {...p,intent:'scorecard',groupBy:'total'},
    {...p,intent:'variance',groupBy:p.region===REGIONS[0]?'region':'product'},
    {...p,intent:'forecast',period:'FY',groupBy:'total'},
    {...p,intent:'pipeline',period:'Snapshot',groupBy:'stage'},
    {...p,intent:'risks',period:'Snapshot',groupBy:'detail'}
   ];
   if(p.intent==='pipeline')return [p,{...p,intent:'forecast',period:'FY',groupBy:'total'}];
   return [p];
 }
 const fmt=(c,lang='en')=>c===null?'—':new Intl.NumberFormat(lang==='fr'?'fr-FR':'en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(c/100);
 const perc=(x,lang)=>x===null?'—':new Intl.NumberFormat(lang==='fr'?'fr-FR':'en-IE',{style:'percent',maximumFractionDigits:1,minimumFractionDigits:1}).format(x);
 const ratio=(a,b)=>b===0?null:a/b;
 function aggregate(rows){const totals={};for(const r of rows)for(const [k,v] of Object.entries(r))if(typeof v==='number')totals[k]=(totals[k]||0)+v;return totals;}
 function enrich(q){
  const rows=q.rows.map(r=>{const o={...r};if(own(o,'revenue')){o.revenueGap=o.revenue-o.planRevenue;o.profit=o.revenue-o.cogs-o.opex;o.planProfit=o.planRevenue-o.planCogs-o.planOpex;o.profitGap=o.profit-o.planProfit;o.margin=ratio(o.profit,o.revenue);o.bookingsGap=o.bookings-o.planBookings;}if(own(o,'actualRevenue')){o.latestRevenue=o.actualRevenue+o.remainingRevenue;o.revenueGap=o.latestRevenue-o.planRevenue;o.latestBookings=o.actualBookings+o.remainingBookings;o.bookingsGap=o.latestBookings-o.planBookings;o.latestProfit=o.actualProfit+o.remainingProfit;o.profitGap=o.latestProfit-o.planProfit;}return o;});
  return {...q,rows};
 }
 function summarize(plan,queries,mode){
  const p=validate(plan),lang=p.lang,F=x=>fmt(x,lang),P=x=>perc(x,lang),L=(en,fr)=>lang==='fr'?fr:en,qs=queries.map(enrich),t=aggregate(qs[0].rows),q=qs[0],cards=[],insights=[],actions=[];
  const card=(label,value,detail='')=>cards.push({label,value,detail});
  const scope=p.region+' · '+p.product+' · '+p.period;
  if(['scorecard','variance','trend','brief'].includes(p.intent)){
    const a=aggregate((p.intent==='brief'?qs[0]:q).rows);
    const revenue=a.revenue||0,planRev=a.planRevenue||0,profit=revenue-(a.cogs||0)-(a.opex||0),planProfit=planRev-(a.planCogs||0)-(a.planOpex||0);
    card(L('Recognised revenue','CA reconnu'),F(revenue),L('vs plan ','vs plan ')+F(revenue-planRev));
    card(L('Revenue attainment','Atteinte CA'),P(ratio(revenue,planRev)),L('Plan ','Plan ')+F(planRev));
    card(L('Operating profit','Résultat opérationnel'),F(profit),L('Margin ','Marge ')+P(ratio(profit,revenue)));
    card(L('Bookings','Commandes'),F(a.bookings||0),L('vs plan ','vs plan ')+F((a.bookings||0)-(a.planBookings||0)));
    insights.push({source:'Q1',text:L('Revenue '+F(revenue)+' vs '+F(planRev)+' plan; gap '+F(revenue-planRev)+'. Year-on-year '+P(ratio(revenue-(a.priorRevenue||0),a.priorRevenue||0))+'.','CA '+F(revenue)+' contre '+F(planRev)+' au plan ; écart '+F(revenue-planRev)+'. Évolution N-1 : '+P(ratio(revenue-(a.priorRevenue||0),a.priorRevenue||0))+'.')});
    insights.push({source:'Q1',text:L('Operating profit gap '+F(profit-planProfit)+' = revenue variance '+F(revenue-planRev)+' + COGS contribution '+F((a.planCogs||0)-(a.cogs||0))+' + opex contribution '+F((a.planOpex||0)-(a.opex||0))+'. This is arithmetic, not a causal attribution.','Écart résultat '+F(profit-planProfit)+' = écart CA '+F(revenue-planRev)+' + contribution coûts directs '+F((a.planCogs||0)-(a.cogs||0))+' + contribution charges '+F((a.planOpex||0)-(a.opex||0))+'. Décomposition arithmétique, pas une cause établie.')});
    const drivers=p.intent==='brief'?qs[1]:q;
    if(['variance','trend','brief'].includes(p.intent)&&drivers.rows.length){const worst=[...drivers.rows].sort((x,y)=>x.revenueGap-y.revenueGap||cmp(x.label,y.label))[0];insights.push({source:drivers.id,text:L('Lowest revenue variance: '+worst.label+' ('+F(worst.revenueGap)+').','Écart CA le plus faible : '+worst.label+' ('+F(worst.revenueGap)+').')});}
    actions.push(L('Review the reported variance with Finance and deal owners; validate timing, volume and pricing before attributing causes.','Examiner l’écart avec Finance et les commerciaux ; valider calendrier, volume et prix avant d’attribuer une cause.'));
  }
  if(p.intent==='forecast'||p.intent==='brief'){
    const f=aggregate((p.intent==='brief'?qs[2]:q).rows),rev=f.actualRevenue+f.remainingRevenue,bk=f.actualBookings+f.remainingBookings,profit=f.actualProfit+f.remainingProfit;
    if(p.intent==='forecast'){card(L('FY revenue estimate','Prévision CA annuelle'),F(rev),L('vs plan ','vs plan ')+F(rev-f.planRevenue));card(L('FY bookings estimate','Prévision commandes annuelle'),F(bk),L('vs plan ','vs plan ')+F(bk-f.planBookings));card(L('Estimated operating profit','Résultat opérationnel estimé'),F(profit),L('vs plan ','vs plan ')+F(profit-f.planProfit));card(L('Remaining booked forecast','Prévision commandes restante'),F(f.remainingBookings),L('December only','Décembre uniquement'));}
    insights.push({source:p.intent==='brief'?'Q3':'Q1',text:L('FY latest estimate is Jan–Nov actuals plus December submitted forecast: revenue '+F(rev)+' ('+F(rev-f.planRevenue)+' vs plan), bookings '+F(bk)+' ('+F(bk-f.planBookings)+' vs plan).','Prévision annuelle = réalisés janv.–nov. + prévision soumise de décembre : CA '+F(rev)+' ('+F(rev-f.planRevenue)+' vs plan), commandes '+F(bk)+' ('+F(bk-f.planBookings)+' vs plan).')});
    actions.push(L('Challenge the December forecast with explicit order/conversion evidence; do not equate bookings with recognised revenue.','Challenger la prévision décembre avec des preuves de commande/conversion ; ne pas assimiler commandes et CA reconnu.'));
  }
  if(p.intent==='pipeline'||p.intent==='brief'){
    const x=aggregate((p.intent==='brief'?qs[3]:q).rows),f=aggregate((p.intent==='brief'?qs[2]:qs[1]).rows),gap=Math.max(0,f.planBookings-f.actualBookings),cov=gap>0?x.decemberWeighted/gap:null;
    if(p.intent==='pipeline'){card(L('Open gross pipeline','Pipeline brut ouvert'),F(x.gross),x.sourceCount+' '+L('open opportunities','opportunités ouvertes'));card(L('Weighted pipeline','Pipeline pondéré'),F(x.weighted),L('Stage probability, not forecast','Probabilité de stade, pas une prévision'));card(L('December weighted','Décembre pondéré'),F(x.decemberWeighted),L('Eligible December close dates','Clôtures prévues en décembre'));card(L('Weighted gap coverage','Couverture pondérée du gap'),cov===null?'—':cov.toFixed(2)+'×',L('Remaining FY bookings gap ','Gap commandes annuel restant ')+F(gap));}
    insights.push({source:p.intent==='brief'?'Q4 + Q3':'Q1 + Q2',text:L('December eligible gross '+F(x.decemberGross)+', weighted '+F(x.decemberWeighted)+' vs remaining FY bookings target gap '+F(gap)+'. Weighted coverage '+(cov===null?'not applicable':cov.toFixed(2)+'×')+'. '+x.overdue+' overdue open deals are not included in December eligibility.','Décembre éligible brut '+F(x.decemberGross)+', pondéré '+F(x.decemberWeighted)+' vs gap de commandes annuel restant '+F(gap)+'. Couverture pondérée '+(cov===null?'non applicable':cov.toFixed(2)+'×')+'. '+x.overdue+' opportunités en retard sont exclues de décembre.')});
    actions.push(L('Review overdue deals and the largest December opportunities with Sales; weighted pipeline is a scenario, not guaranteed bookings.','Revoir les opportunités en retard et les plus importantes de décembre avec Sales ; le pondéré reste un scénario, pas des commandes garanties.'));
  }
  if(p.intent==='risks'||p.intent==='brief'){
    const rx=p.intent==='brief'?qs[4]:q,v=aggregate(rx.rows),n=rx.rows.length;
    if(p.intent==='risks'){card(L('Flagged opportunities','Opportunités signalées'),String(n),L('Unique open deals','Opportunités ouvertes uniques'));card(L('Gross exposure','Exposition brute'),F(v.gross||0),L('Not expected loss','Pas une perte estimée'));card(L('Overdue','En retard'),String(v.overdue||0),L('Close date before snapshot','Date de clôture avant snapshot'));card(L('Stale activity','Activité obsolète'),String(v.stale||0),L('More than 30 days','Plus de 30 jours'));}
    insights.push({source:rx.id,text:L(n+' distinct open deals meet at least one rule (overdue, stale or ≥2 slips); gross '+F(v.gross||0)+'. Rules can overlap. Exposure is not a predicted loss.',n+' opportunités ouvertes répondent à au moins une règle (retard, inactivité ou ≥2 reports) ; brut '+F(v.gross||0)+'. Les règles peuvent se chevaucher. Ce n’est pas une perte prévue.')});
    if(n)actions.push(L('Start with '+rx.rows[0].label+' (highest weighted amount among flags); verify customer commitment and next milestone.','Commencer par '+rx.rows[0].label+' (montant pondéré le plus élevé parmi les alertes) ; vérifier l’engagement client et la prochaine étape.'));
  }
  if(p.intent==='customers'){
    const top=q.rows.slice(0,5),amount=t.bookings||0,top5=sum(top,r=>r.bookings);
    card(L('Closed-won bookings','Commandes gagnées'),F(amount),q.rows.length+' '+L('active fictional accounts','clients fictifs actifs'));card(L('Top five share','Part des 5 premiers'),P(ratio(top5,amount)),F(top5));card(L('Leading account','Premier compte'),top[0]?.label||'—',top[0]?F(top[0].bookings):'—');card(L('Booking lines','Lignes de commande'),String(t.sourceCount||0),L('Reconciles to finance bookings','Rapproché des commandes Finance'));
    insights.push({source:'Q1',text:L('Top five accounts represent '+P(ratio(top5,amount))+' of scoped closed-won bookings. This is not recognised revenue or customer profitability.','Les cinq premiers comptes représentent '+P(ratio(top5,amount))+' des commandes gagnées du périmètre. Ce n’est ni le CA reconnu ni la rentabilité client.')});
    actions.push(L('Review concentration and account plans; investigate product cross-sell only with additional account-level evidence.','Examiner la concentration et les plans comptes ; rechercher du cross-sell avec des preuves supplémentaires.'));
  }
  return {plan:p,mode,scope,asOf,cards,insights,actions,queries:qs,definitions:{amount:'EUR cents',probability:'Stage policy percentage',forecast:'Jan–Nov actual + December submitted forecast',risk:'Overdue or last activity >30 days or ≥2 slips'}};
 }
 function runMemory(data,plan){const queries=subPlans(plan).map((p,i)=>({...compile(p),id:'Q'+(i+1),rows:memoryRows(data,p),executed:false}));return summarize(plan,queries,'browser_rules');}
 return {REGIONS,PRODUCTS,PERIODS,TOPICS,INTENT_GROUP,DEFAULT_GROUP,validate,parseQuestion,compile,subPlans,memoryRows,summarize,runMemory,fmt,perc};
}
const BI=createBI();
if(typeof module!=='undefined'&&module.exports)module.exports=BI;
