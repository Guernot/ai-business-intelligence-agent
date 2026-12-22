'use strict';
const fs=require('node:fs'),path=require('node:path'),{createWarehouse}=require('../src/warehouse.cjs');
const file=path.resolve(process.argv[2]||'output/fictional-warehouse.sqlite');
if(fs.existsSync(file)){console.error('Refusing to overwrite '+file+'; choose another output path.');process.exit(1);}
fs.mkdirSync(path.dirname(file),{recursive:true});const db=createWarehouse(file);console.log(JSON.stringify({file,finance:db.prepare('SELECT COUNT(*) AS n FROM finance').get().n,bookings:db.prepare('SELECT COUNT(*) AS n FROM booking').get().n,opportunities:db.prepare('SELECT COUNT(*) AS n FROM opportunity').get().n},null,2));db.close();
