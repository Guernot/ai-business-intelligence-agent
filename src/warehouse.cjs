'use strict';
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),path=require('node:path');
const BI=require('../web/engine.js'),makeData=require('../web/data.js');
const schema=fs.readFileSync(path.join(__dirname,'../sql/schema.sql'),'utf8');
function populate(db,data=makeData()){
 db.exec(schema);
 const tables=[['account',data.accounts],['finance',data.finance],['booking',data.bookings],['opportunity',data.pipeline]];
 db.exec('BEGIN');
 try{for(const [name,rows] of tables){const fields=Object.keys(rows[0]),stmt=db.prepare('INSERT INTO '+name+' ('+fields.join(',')+') VALUES ('+fields.map(()=>'?').join(',')+')');for(const row of rows)stmt.run(...fields.map(k=>row[k]));}db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
}
function createWarehouse(filename=':memory:'){
 const db=new DatabaseSync(filename);
 populate(db);
 db.exec('PRAGMA query_only=ON');
 return db;
}
function runSQL(db,plan,mode='local_rules_sql'){
 const queries=BI.subPlans(plan).map((p,i)=>{const q=BI.compile(p),rows=db.prepare(q.sql).all(q.params).map(r=>({...r}));return {...q,id:'Q'+(i+1),rows,executed:true};});
 return BI.summarize(plan,queries,mode);
}
module.exports={createWarehouse,runSQL,populate};
