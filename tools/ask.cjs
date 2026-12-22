'use strict';
const BI=require('../web/engine.js'),{createWarehouse,runSQL}=require('../src/warehouse.cjs');
const question=process.argv.slice(2).join(' '),p=BI.parseQuestion(question);
if(!p.plan){console.log(JSON.stringify(p,null,2));process.exitCode=2;}else{const db=createWarehouse();try{console.log(JSON.stringify(runSQL(db,p.plan),null,2));}finally{db.close();}}
