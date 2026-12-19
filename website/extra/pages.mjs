import fs from 'node:fs';
import {createHash} from 'node:crypto';
const files=fs.readdirSync('pages').filter(x=>/^\d-\d\d\.png$/.test(x)).sort();
const layouts=10;
const rows=Array.from({length:layouts},()=>[]);
const seen=new Set();
for(const f of files){
  const bytes=fs.readFileSync('pages/'+f);
  const digest=createHash('sha256').update(bytes).digest('hex');
  if(seen.has(digest))throw Error('Duplicate LCD state '+f);
  seen.add(digest);
  rows[Number(f[0])].push('data:image/png;base64,'+bytes.toString('base64'));
}
if(!rows.every((row,i)=>i===3?!row.length:row.length>=2))throw Error('Missing pages');
const steps=Array.from({length:layouts},(_,mode)=>[1,2,3].map(n=>{
 const name='pages/auto-'+mode+'-0'+n+'.png';
 return 'data:image/png;base64,'+fs.readFileSync(name).toString('base64');
}));
fs.writeFileSync('public/assets/pages.js','// Generated from the App Grid renderer by extra/pages.mjs\nwindow.appGridPages='+JSON.stringify(rows,null,2)+';\nwindow.appGridDemo='+JSON.stringify(steps,null,2)+';\n');
console.log('Screens per layout including the original device captures:',rows.map(a=>a.length+1));
