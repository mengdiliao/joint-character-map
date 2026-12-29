// A3-96 character-count distribution. Node.js 18+, no dependencies.
// Usage: node plot_a3_96_character_counts.mjs candidate_results.csv [output.svg]
// Source: charmap_explore, thesis/final-experiments,
// runs/experiment_abc/report/candidate_results.csv
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const PIN='4aef5d3637d7d2871ef915dff84174a15d966f40';
function parse(text) {
  const rows=[]; let row=[],field='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){if(q&&text[i+1]==='"'){field+='"';i++;}else q=!q;}
    else if(!q&&c===','){row.push(field);field='';}
    else if(!q&&(c==='\r'||c==='\n')){
      if(c==='\r'&&text[i+1]==='\n')i++;
      row.push(field);if(row.some(v=>v!==''))rows.push(row);row=[];field='';
    }else field+=c;
  }
  if(q)throw Error('Unclosed quoted field');
  if(field||row.length){row.push(field);rows.push(row);}
  const h=rows.shift();
  return rows.map(r=>{if(r.length!==h.length)throw Error('CSV width mismatch');return Object.fromEntries(h.map((k,i)=>[k,r[i]]));});
}
export function summarize(text) {
  const rows=parse(text);
  if(rows.length!==816)throw Error('Archive row count mismatch');
  const pool=w=>rows.filter(r=>r.group==='A3-96'&&r.workload===w);
  const u=pool('uniform'),z=pool('zipf');
  for(const p of [u,z]){
    if(p.length!==96||new Set(p.map(r=>r.proposal_id)).size!==96||p.some(r=>r.candidate_status!=='valid'||r.evaluation_status!=='evaluated'||+r.false_negatives!==0||!Number.isInteger(+r.character_count)||+r.character_count<1||+r.character_count>8||r.positions.split(';').length!==+r.character_count))throw Error('Invalid pool');
    const calls=new Map();
    for(const r of p)calls.set(r.source_condition,(calls.get(r.source_condition)||0)+1);
    if(calls.size!==8||[...calls.values()].some(n=>n!==12))throw Error('Response coverage mismatch');
  }
  const key=r=>JSON.stringify([r.source_condition,r.proposal_id,r.character_count,r.positions]);
  if(JSON.stringify(u.map(key).sort())!==JSON.stringify(z.map(key).sort()))throw Error('Workload pools differ');
  const counts=Array.from({length:8},(_,i)=>u.filter(r=>+r.character_count===i+1).length);
  const unique=new Set(u.map(r=>r.positions)).size;
  if(counts.join(',')!=='0,19,43,22,9,2,1,0'||unique!==78)throw Error('Unexpected counts');
  return {counts,slots:u.length,unique,workloadsMatch:true};
}
export function render(counts) {
  if(counts.length!==8||counts.some(n=>!Number.isInteger(n)||n<0)||counts.reduce((s,n)=>s+n,0)!==96||Math.max(...counts)>50)throw Error('Invalid histogram');
  const W=900,H=382,C={ink:'#202832',muted:'#53616C',grid:'#E2E6E9',teal:'#087E75',paper:'#FFFFFF'};
  const a=['<svg xmlns="http://www.w3.org/2000/svg" width="154mm" height="'+(154*H/W).toFixed(4)+'mm" viewBox="0 0 900 382" role="img"><title>Character counts selected in A3-96</title>','<rect x="0" y="0" width="900" height="382" fill="'+C.paper+'"/>','<g font-family="DejaVu Sans, Arial, sans-serif" font-size="19" fill="'+C.ink+'" text-anchor="middle">'];
  const tx=(x,y,s,attrs='')=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+s+'</text>';
  const line=(x,y,X,Y,c)=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="1.3"/>';
  const y=n=>+(302-5.2*n).toFixed(4);
  a.push(tx(96,23,'Number of proposals','text-anchor="start" font-size="20"'));
  for(let n=0;n<=50;n+=10){
    a.push(line(96,y(n),864,y(n),n===0?C.muted:C.grid));
    a.push(tx(82,y(n)+6,n,'text-anchor="end" fill="'+C.muted+'"'));
  }
  counts.forEach((n,i)=>{
    const x=144+96*i,h=+(5.2*n).toFixed(4);
    if(n>0)a.push('<rect x="'+(x-27)+'" y="'+y(n)+'" width="54" height="'+h+'" fill="'+C.teal+'"/>');
    a.push(tx(x,y(n)-11,n,'font-size="19"'));
    a.push(tx(x,332,i+1));
  });
  a.push(tx(480,365,'Selected character count (k)','font-size="20"'));
  return a.concat('</g></svg>').join('\n')+'\n';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [input,output='a3_96_character_counts.svg']=process.argv.slice(2);
  if(!input)throw Error('Supply archived candidate_results.csv');
  const bytes=readFileSync(input);
  const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(sha!==PIN)throw Error('Input blob SHA mismatch: '+sha);
  const s=summarize(bytes.toString('utf8'));
  writeFileSync(output,render(s.counts));
  console.log(JSON.stringify(s));
}
