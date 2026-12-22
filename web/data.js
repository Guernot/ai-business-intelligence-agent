/* Independently generated, fictional business data; no employer datasets. */
function makeBusinessData(){
  const regions=['France','Benelux','DACH','Nordics'],products=['Market Insights','Data Platform','Advisory','Consumer Analytics'];
  const stages=['Discovery','Qualification','Proposal','Negotiation'],prob=[10,30,60,85],category=['Pipeline','Pipeline','Upside','Commit'];
  const asOf='2026-11-30';let seed=243819;
  const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
  const date=days=>new Date(Date.parse(asOf)+days*86400000).toISOString().slice(0,10);
  const cents=euros=>Math.round(euros*100),pct=(v,p)=>Math.round(v*p/100);
  const finance=[],bookings=[],accounts=[],pipeline=[];
  for(let r=0;r<regions.length;r++)for(let a=0;a<16;a++)accounts.push({id:'A'+String(r*16+a+1).padStart(3,'0'),name:'Fictional account '+String(r*16+a+1).padStart(3,'0'),region:regions[r]});
  for(let month=1;month<=12;month++)for(let r=0;r<regions.length;r++)for(let p=0;p<products.length;p++){
    const region=regions[r],product=products[p],closed=month<=11;
    const plan=cents((76000+r*12500+p*6800+rand(28000))*(1+month*.021));
    const attainment=[88,102,95,108][r]+[1,4,-7,0][p]+rand(17)-8;
    const revenue=closed?pct(plan,attainment):null,py=pct(plan,77+rand(18));
    const cogsPlan=pct(plan,39+p*3),opexPlan=pct(plan,22+r);
    const cogs=closed?pct(revenue,39+p*3+rand(7)-2):null,opex=closed?pct(opexPlan,95+rand(18)):null;
    const bookingPlan=pct(plan,109+rand(13)),booked=closed?pct(bookingPlan,attainment+rand(16)-7):null,bookingPy=pct(bookingPlan,75+rand(25));
    const revFc=closed?null:pct(plan,attainment+rand(9)-4),bookingFc=closed?null:pct(bookingPlan,attainment+rand(11)-5);
    const cogsFc=closed?null:pct(revFc,40+p*3),opexFc=closed?null:pct(opexPlan,101+rand(5));
    finance.push({month,region,product,revenue_cents:revenue,plan_revenue_cents:plan,prior_revenue_cents:py,cogs_cents:cogs,plan_cogs_cents:cogsPlan,opex_cents:opex,plan_opex_cents:opexPlan,bookings_cents:booked,plan_bookings_cents:bookingPlan,prior_bookings_cents:bookingPy,forecast_revenue_cents:revFc,forecast_cogs_cents:cogsFc,forecast_opex_cents:opexFc,forecast_bookings_cents:bookingFc});
    if(closed){let remaining=booked;for(let i=0;i<4;i++){const a=accounts[r*16+((month*3+p*5+i*4)%16)];const amount=i===3?remaining:Math.floor(booked*(20+rand(10))/100);remaining-=amount;bookings.push({id:'B'+String(bookings.length+1).padStart(4,'0'),month,region,product,account_id:a.id,account:a.name,amount_cents:amount});}}
  }
  for(let i=0;i<288;i++){
    const r=rand(regions.length),p=rand(products.length),s=rand(stages.length),a=accounts[r*16+rand(16)];
    const amount=cents(16000+rand(110000)),d=i%11===0?-(1+rand(55)):1+rand(84),activity=i%7===0?-(31+rand(55)):-rand(30);
    pipeline.push({id:'O'+String(i+1).padStart(3,'0'),account:a.name,account_id:a.id,region:regions[r],product:products[p],stage:stages[s],category:category[s],probability:prob[s],amount_cents:amount,close_date:date(d),last_activity:date(activity),slips:i%13===0?2+rand(3):rand(2)});
  }
  return {version:1,synthetic:true,asOf,regions,products,stages,finance,bookings,accounts,pipeline};
}
if(typeof module!=='undefined'&&module.exports)module.exports=makeBusinessData;
