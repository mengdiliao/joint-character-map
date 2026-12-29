// Experiment B candidate performance and mean information-loss decomposition.
// Node.js 18+, no dependencies.
// Usage: node plot_experiment_b.mjs candidate_results.csv condition_summary.csv baseline_results.csv [output-directory]
// Authoritative inputs: charmap_explore, thesis/final-experiments, runs/experiment_abc/report/.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const PINS=['4aef5d3637d7d2871ef915dff84174a15d966f40','970a00f89c1b0ec35d81c7a3155706e91b9e2a93','c859feeb9459f337b8f2f93249441d1029cd123c'];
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
export function summarize(candidateText,summaryText,baselineText){
  const c=parse(candidateText),s=parse(summaryText),b=parse(baselineText);
  if(c.length!==816||s.length!==54||b.length!==4)throw Error('Archive row count mismatch');
  const close=(a,b)=>{if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a-b)>1e-8)throw Error('Numerical mismatch '+a+' vs '+b);};
  const key=a=>JSON.stringify(a.map(x=>[x.source_condition,x.proposal_id,x.positions,x.pruning_pct,x.projection_loss_pp,x.hashing_loss_pp]).sort());
  return ['uniform','zipf'].map(w=>{
    const pool=g=>c.filter(x=>x.group===g&&x.workload===w);
    if(key(pool('B0'))!==key(pool('A3'))||key(pool('B0'))!==key(pool('C0'))||key(pool('B2'))!==key(pool('C2')))throw Error('Alias mismatch');
    const oracle=+b.find(x=>x.workload===w&&x.algorithm==='Oracle').pruning_pct;
    const bloom=+b.find(x=>x.workload===w&&x.algorithm==='OptimizedBloom').pruning_pct;
    return {w,bloom,oracle,groups:['B0','B1','B2','B3'].map(g=>{
      const a=pool(g).sort((a,b)=>a.proposal_id<b.proposal_id?-1:a.proposal_id>b.proposal_id?1:0);
      if(a.length!==12||new Set(a.map(x=>x.proposal_id)).size!==12||a.some(x=>x.candidate_status!=='valid'||x.evaluation_status!=='evaluated'||+x.false_negatives!==0||x.positions.split(';').length!==+x.character_count))throw Error('Invalid pool '+w+g);
      for(const x of a)close(+x.pruning_pct + +x.projection_loss_pp + +x.hashing_loss_pp,oracle);
      const avg=k=>a.reduce((s,x)=>s+Number(x[k]),0)/a.length;
      const values=a.map(x=>+x.pruning_pct),mean=avg('pruning_pct'),best=Math.max(...values),hash=avg('hashing_loss_pp'),projection=avg('projection_loss_pp');
      const sm=s.find(x=>x.group===g&&x.workload===w);
      close(mean,+sm.mean_pruning_pct);close(best,+sm.best_of_12_pruning_pct);close(mean+hash+projection,oracle);
      if(values.some(v=>!Number.isFinite(v)||v<0||v>25)||[hash,projection].some(v=>v<0))throw Error('Plot bounds');
      return {g,values,mean,hash,projection,best};
    })};
  });
}
const C={ink:'#202832',muted:'#53616C',grid:'#E2E6E9',teal:'#087E75',blue:'#3E679C',amber:'#E6AD64',projection:'#AEBDCC',paper:'#FFFFFF'};
const W=900,H=452,TOP=80,BOTTOM=348,LEFTS=[70,518],PW=370;
const n=x=>+x.toFixed(3);
const labels=[['Basic','Input'],['Profiles',''],['Raw 8K',''],['Profiles +','Raw 8K']];
const tx=(x,y,s,a='')=>'<text x="'+n(x)+'" y="'+n(y)+'" '+a+'>'+s+'</text>';
const line=(x,y,X,Y,c,extra='')=>'<line x1="'+n(x)+'" y1="'+n(y)+'" x2="'+n(X)+'" y2="'+n(Y)+'" stroke="'+c+'" stroke-width="1.3" '+extra+'/>';
const rect=(x,y,w,h,fill,extra='')=>'<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" fill="'+fill+'" '+extra+'/>';
const circle=(x,y,r,extra='')=>'<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+r+'" '+extra+'/>';
const diamond=(x,y,r)=>'<path d="M'+n(x)+' '+n(y-r)+' L'+n(x+r)+' '+n(y)+' L'+n(x)+' '+n(y+r)+' L'+n(x-r)+' '+n(y)+' Z" fill="'+C.teal+'" stroke="'+C.ink+'" stroke-width="1.3"/>';
const start=title=>['<svg xmlns="http://www.w3.org/2000/svg" width="154mm" height="'+(154*H/W).toFixed(4)+'mm" viewBox="0 0 900 452" role="img"><title>'+title+'</title>',rect(0,0,W,H,C.paper),'<g font-family="DejaVu Sans, Arial, sans-serif" font-size="18" fill="'+C.ink+'" text-anchor="middle">'];
const finish=a=>a.concat('</g></svg>').join('\n')+'\n';
const cx=(p,i)=>LEFTS[p]+PW*(i+.5)/4;
function frame(a,p,max,step){
  const L=LEFTS[p],Y=v=>BOTTOM-(BOTTOM-TOP)*v/max;
  a.push(tx(L+PW/2,60,p===0?'Uniform':'Zipfian','font-size="21" font-weight="bold"'));
  for(let v=0;v<=max;v+=step){
    a.push(line(L,Y(v),L+PW,Y(v),v===0?C.muted:C.grid));
    a.push(tx(L-12,Y(v)+6,v,'text-anchor="end" fill="'+C.muted+'"'));
  }
  for(let i=0;i<4;i++){
    a.push(tx(cx(p,i),374,'B'+i,'font-size="17" font-weight="bold"'));
    a.push(tx(cx(p,i),395,labels[i][0],'font-size="17"'));
    if(labels[i][1])a.push(tx(cx(p,i),415,labels[i][1],'font-size="17"'));
  }
  return Y;
}
export function renderPerformance(data){
  const a=start('Experiment B mean and best observed pruning rates');
  const meanStyle='stroke="'+C.teal+'" stroke-width="1.5"';
  const meanFill='#D6EAE7';
  a.push(rect(175,13,22,17,meanFill,meanStyle),tx(207,27,'Mean','text-anchor="start"'));
  a.push(rect(330,13,22,17,C.teal),tx(362,27,'Best of 12','text-anchor="start"'));
  a.push(line(530,22,563,22,C.blue,'stroke-dasharray="7 5" style="stroke-width:2"'),tx(575,28,'Optimized Bloom','text-anchor="start"'));
  a.push(tx(18,214,'Pruning rate (%)','transform="rotate(-90 18 214)" font-size="19"'));
  data.forEach((d,p)=>{
    const Y=frame(a,p,25,5),L=LEFTS[p];
    d.groups.forEach((g,i)=>{
      const x=cx(p,i),width=30,gap=5;
      // Both bars are centered as a pair on the condition tick.
      a.push(rect(x-gap/2-width,Y(g.mean),width,BOTTOM-Y(g.mean),meanFill,meanStyle));
      a.push(rect(x+gap/2,Y(g.best),width,BOTTOM-Y(g.best),C.teal));
    });
    // Same exact workload-specific baseline; white underlay keeps the line legible over teal.
    a.push(line(L,Y(d.bloom),L+PW,Y(d.bloom),C.paper,'stroke-dasharray="7 5" style="stroke-width:4"'));
    a.push(line(L,Y(d.bloom),L+PW,Y(d.bloom),C.blue,'stroke-dasharray="7 5" style="stroke-width:2"'));
  });
  return finish(a);
}
export function renderLoss(data){
  const a=start('Experiment B mean information-loss decomposition');
  // Fine diagonal strokes distinguish the similarly light loss colors in grayscale.
  a.push('<defs><pattern id="hash-hatch" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 9L9 0M8 10L10 8" stroke="#815622" stroke-opacity="0.34" stroke-width="1.1"/></pattern></defs>');
  a.push(rect(80,13,22,17,C.teal),tx(110,27,'Actual pruning','text-anchor="start"'));
  a.push(rect(313,13,22,17,C.amber),rect(313,13,22,17,'url(#hash-hatch)'),tx(343,27,'Hashing loss','text-anchor="start"'));
  a.push(rect(566,13,22,17,C.projection),tx(596,27,'Projection loss','text-anchor="start"'));
  a.push(tx(18,214,'Pruning (%) / loss (pp)','transform="rotate(-90 18 214)" font-size="19"'));
  data.forEach((d,p)=>{
    const Y=frame(a,p,100,20);
    d.groups.forEach((g,i)=>{
      let sum=0;const x=cx(p,i)-33;
      [[g.mean,C.teal],[g.hash,C.amber],[g.projection,C.projection]].forEach(([v,color],j)=>{
        const y=Y(sum+v),h=Y(sum)-y;
        a.push(rect(x,y,66,h,color));
        if(j===1)a.push(rect(x,y,66,h,'url(#hash-hatch)'));
        if(v>=10)a.push(tx(x+33,y+h/2+6,v.toFixed(1),'font-size="18" fill="'+(j===0?C.paper:C.ink)+'"'+(j===0?' font-weight="bold"':'')));
        sum+=v;
      });
      // Keep the measured Oracle total, including the small gap below 100%.
      a.push(rect(x,Y(sum),66,BOTTOM-Y(sum),'none','stroke="'+C.muted+'" stroke-width="0.65"'));
    });
  });
  return finish(a);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [candidate,summary,baseline,output='.']=process.argv.slice(2);
  if(!candidate||!summary||!baseline)throw Error('Supply all three archived CSV files');
  const texts=[candidate,summary,baseline].map((path,i)=>{
    const bytes=readFileSync(path),sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    if(sha!==PINS[i])throw Error('Input blob SHA mismatch: '+path+' '+sha);
    return bytes.toString('utf8');
  });
  const data=summarize(...texts);mkdirSync(output,{recursive:true});
  writeFileSync(join(output,'experiment_b_candidate_performance.svg'),renderPerformance(data));
  writeFileSync(join(output,'experiment_b_information_loss.svg'),renderLoss(data));
  console.log('Verified 8 pools, 96 evaluated proposal slots, summary matches, Oracle totals, aliases and source blob hashes.');
}
