// Chapter 5 AI interaction and selected-representation runtime figures.
// Node.js 18+, no dependencies.
// Usage: node plot_overheads.mjs ai_overheads.csv runtime_comparison.csv runtime_summary.csv runtime_iterations.csv [output-directory]
// Authoritative archive: charmap_explore, thesis/final-experiments.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const PINS=["57923bdf1083fa544e14d8313d0d9b297018e242","8af0de26e4fd5d0243dcd0ef3bceb99fa775c61a","0dc772a7a143b65e9c4f37ae11afca91a9362c06","f23ed707ecb6d1f4ba2345e61d15ecb2d7b85bdc"];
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
export function summarize(aiText,comparisonText,summaryText,iterationText){
  const ai=parse(aiText),cmp=parse(comparisonText),sm=parse(summaryText),it=parse(iterationText);
  if(ai.length!==29||cmp.length!==14||sm.length!==27||it.length!==270)throw Error('Row count mismatch');
  const close=(a,b)=>{if(!Number.isFinite(+a)||!Number.isFinite(+b)||Math.abs(+a-+b)>1e-10)throw Error('Numerical mismatch '+a+' vs '+b);};
  const key=x=>[x.design_id,x.operation,x.workload].join('|');
  for(const s of sm){
    const rows=it.filter(x=>key(x)===key(s)),v=rows.map(x=>+x.seconds);
    if(v.length!==10||new Set(rows.map(x=>x.fork+':'+x.iteration)).size!==10)throw Error('Iteration count');
    const m=v.reduce((a,b)=>a+b,0)/10,sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/9);
    close(m,s.mean_seconds);close(sd,s.stddev_seconds);
  }
  const lookup=(id,op,w)=>sm.find(x=>x.design_id===id&&x.operation===op&&x.workload===w);
  const fields=['input_tokens','output_tokens','counting_seconds','generation_seconds'];
  const groups=['A3','B1','C1','B2','B3','C3','C4'], labels=['Basic Input','Profiles','Raw 2K','Raw 8K','Profiles + Raw 8K','Raw 16K','Raw 32K'];
  const interactions=groups.map((g,i)=>{
    const rows=ai.filter(x=>x.group===g);
    if(rows.length!==(i===0?1:2))throw Error('Request count');
    return {label:labels[i],points:(i===0?rows:['uniform','zipf'].map(w=>rows.find(x=>x.workloads===w))).map(r=>{
      if(r.status!=='complete'||r.stop_reason!=='end_turn'||+r.cache_creation_input_tokens!==0||+r.cache_read_input_tokens!==0)throw Error('Incomplete request');
      close(r.input_tokens,r.estimated_input_tokens);close(r.output_tokens,+r.thinking_tokens+ +r.non_thinking_output_tokens);
      return fields.map(k=>+r[k]);
    })};
  });
  const names={B0:'Basic Input',B1:'Profiles',B2:'Raw 8K',B3:'Profiles + Raw 8K',C4:'Raw 32K'};
  const runtime=['uniform','zipf'].map(w=>{
    const ref=cmp.find(r=>r.group==='OptimizedBloom'&&r.workload===w);
    const rows=cmp.filter(r=>r.workload===w);
    for(const r of rows)for(const op of ['construction','pruning']){
      const s=lookup(r.design_id,op,op==='construction'?'':w),b=lookup('OptimizedBloom',op,op==='construction'?'':w);
      close(r[op+'_mean_seconds'],s.mean_seconds);close(r[op+'_stddev_seconds'],s.stddev_seconds);
      close(r[op+'_ratio_vs_bloom'],+s.mean_seconds/+b.mean_seconds);
    }
    const selected=rows.filter(r=>Object.hasOwn(names,r.group)).map(r=>({label:names[r.group],k:r.positions.split(';').length,v:['construction','pruning'].map(op=>[+r[op+'_ratio_vs_bloom'],+r[op+'_stddev_seconds']/+ref[op+'_mean_seconds']])}));
    if(selected.length!==5)throw Error('Representative count');
    return {w,rows:Object.values(names).map(label=>selected.find(r=>r.label===label))};
  });
  return {interactions,runtime};
}
const C={ink:'#202832',muted:'#53616C',grid:'#E2E6E9',teal:'#087E75',purple:'#8055A6',blue:'#3E679C',paper:'#FFFFFF'};
const n=x=>+x.toFixed(3);
const tx=(x,y,s,a='')=>'<text x="'+n(x)+'" y="'+n(y)+'" '+a+'>'+s+'</text>';
const line=(x,y,X,Y,c,a='')=>'<line x1="'+n(x)+'" y1="'+n(y)+'" x2="'+n(X)+'" y2="'+n(Y)+'" stroke="'+c+'" stroke-width="1.3" '+a+'/>';
const rect=(x,y,w,h,fill)=>'<rect x="'+n(x)+'" y="'+n(y)+'" width="'+n(w)+'" height="'+n(h)+'" fill="'+fill+'"/>';
const dot=(x,y,r,fill)=>'<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+r+'" fill="'+fill+'"/>';
const diamond=(x,y,r,fill)=>'<path d="M'+n(x)+' '+n(y-r)+' L'+n(x+r)+' '+n(y)+' L'+n(x)+' '+n(y+r)+' L'+n(x-r)+' '+n(y)+' Z" fill="'+fill+'"/>';
const start=(title,h)=>['<svg xmlns="http://www.w3.org/2000/svg" width="154mm" height="'+(154*h/900).toFixed(4)+'mm" viewBox="0 0 900 '+h+'" role="img"><title>'+title+'</title>',rect(0,0,900,h,C.paper),'<g font-family="DejaVu Sans, Arial, sans-serif" font-size="19" fill="'+C.ink+'" text-anchor="middle">'];
const finish=a=>a.concat('</g></svg>').join('\n')+'\n';
export function renderAI(data){
  const a=start('AI interaction overheads',700);
  a.push(dot(219,23,5,C.teal),tx(231,29,'Uniform','text-anchor="start"'),diamond(365,23,6,C.purple),tx(378,29,'Zipfian','text-anchor="start"'),rect(515,18,10,10,C.muted),tx(534,29,'Shared request','text-anchor="start"'));
  const panels=[
    {title:'Input tokens (log scale)',ticks:[100,1000,10000,100000,1000000],labels:['100','1K','10K','100K','1M'],scale:v=>(Math.log10(v)-2)/4},
    {title:'Output tokens',ticks:[0,1000,2000,3000,4000],labels:['0','1K','2K','3K','4K'],scale:v=>v/4000},
    {title:'Token counting (s)',ticks:[0,.2,.4,.6,.8],labels:['0','0.2','0.4','0.6','0.8'],scale:v=>v/.8},
    {title:'Generation (s)',ticks:[0,10,20,30,40],labels:['0','10','20','30','40'],scale:v=>v/40}
  ];
  panels.forEach((p,j)=>{
    const block=Math.floor(j/2),L=j%2===0?238:577,W=295,T=94+block*327,B=T+240,X=v=>L+W*p.scale(v);
    a.push(tx(L+W/2,T-23,p.title,'font-size="21" font-weight="bold"'));
    p.ticks.forEach((v,i)=>{a.push(line(X(v),T-7,X(v),B,C.grid),tx(X(v),B+25,p.labels[i],'fill="'+C.muted+'"'));});
    data.forEach((r,i)=>{
      const y=T+12+i*35;
      if(j%2===0)a.push(tx(12,y+6,r.label,'text-anchor="start"'));
      a.push(line(L,y,L+W,y,C.grid,'stroke-opacity="0.5"'));
      if(r.points.length===1){const x=X(r.points[0][j]);a.push(rect(x-5,y-5,10,10,C.muted));}
      else{a.push(dot(X(r.points[0][j]),y-5,5,C.teal),diamond(X(r.points[1][j]),y+5,6,C.purple));}
    });
  });
  return finish(a);
}
export function renderRuntime(data){
  const a=start('Relative construction and pruning time',598);
  const Ls=[308,607],W=266,top=103,step=40,blocks=[0,258];
  a.push(line(227,22,263,22,C.blue,'stroke-dasharray="7 5" style="stroke-width:2"'),tx(274,28,'Optimized Bloom','text-anchor="start"'));
  a.push(line(504,22,548,22,C.teal,'style="stroke-width:2"'),line(504,15,504,29,C.teal),line(548,15,548,29,C.teal),dot(526,22,5,C.teal),tx(560,28,'Mean ± SD (normalized)','text-anchor="start"'));
  ['Construction','Pruning'].forEach((label,j)=>a.push(tx(Ls[j]+W/2,64,label,'font-size="21" font-weight="bold"')));
  data.forEach((d,p)=>{
    const T=top+blocks[p],bottom=T+step*4+20;
    a.push(tx(12,T-17,p===0?'Uniform':'Zipfian','font-size="21" font-weight="bold" text-anchor="start"'));
    Ls.forEach((L,j)=>{
      const X=v=>L+W*v/2;
      for(let v=0;v<=2;v+=.5){a.push(line(X(v),T-12,X(v),bottom,v===1?C.blue:C.grid,v===1?'stroke-dasharray="7 5" style="stroke-width:2"':''));a.push(tx(X(v),bottom+24,String(v),'fill="'+C.muted+'"'));}
      d.rows.forEach((r,i)=>{
        const y=T+i*step,[m,sd]=r.v[j],lo=m-sd,hi=m+sd;
        if(lo<0||hi>2)throw Error('Whisker out of bounds');
        if(j===0)a.push(tx(12,y+6,r.label,'text-anchor="start"'));
        a.push(line(L,y,L+W,y,C.grid,'stroke-opacity="0.6"'),line(X(lo),y,X(hi),y,C.teal,'style="stroke-width:2"'),line(X(lo),y-6,X(lo),y+6,C.teal),line(X(hi),y-6,X(hi),y+6,C.teal),dot(X(m),y,5,C.teal));
      });
    });
  });
  a.push(tx(590,591,'Time relative to Optimized Bloom (×)','font-size="20"'));
  return finish(a);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [ai,cmp,summary,iterations,output='.']=process.argv.slice(2);
  if(!ai||!cmp||!summary||!iterations)throw Error('Supply four archived CSV files');
  const texts=[ai,cmp,summary,iterations].map((path,i)=>{
    const bytes=readFileSync(path),sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    if(sha!==PINS[i])throw Error('Input blob SHA mismatch: '+path);
    return bytes.toString('utf8');
  });
  const data=summarize(...texts);mkdirSync(output,{recursive:true});
  writeFileSync(join(output,'ai_interaction_overheads.svg'),renderAI(data.interactions));
  writeFileSync(join(output,'selected_representation_runtime.svg'),renderRuntime(data.runtime));
  console.log('Verified 13 requests, 27 JMH summaries, 270 iterations, 14 comparison associations.');
}
