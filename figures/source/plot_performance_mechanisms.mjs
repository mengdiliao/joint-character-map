// Section 2.3 thesis figures; adapted from charmap_explore/scripts/plot_preliminary_performance_limits.mjs.
// Node.js 18+, no third-party packages. Usage:
// node plot_performance_mechanisms.mjs /path/to/position_budget_sensitivity.csv /path/to/performance_limits.csv /output/directory
// No experimental runs or input modifications. Inputs must match archived Git blobs.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
function render(csv, companion) {
  const parse=s=>{const ls=s.trim().split(/\r?\n/),h=ls.shift().split(",");return ls.map(l=>{const v=l.split(",");if(v.length!==h.length)throw Error("CSV width");return Object.fromEntries(h.map((k,i)=>[k,v[i]]))})};
  const rows=parse(csv), checks=parse(companion), P=[500,2000,8000,32000,128000], B=[.512,1.024,2.048,4.096];
  if(rows.length!==322||checks.length!==40)throw Error("Unexpected archive dimensions");
  const panels=[{id:"uniform",method:"Random_Uniform",pos:"1;3;5;11",label:"(a) Uniform",S:"S = (1, 3, 5, 11)"},{id:"zipf",method:"Random_Zipf",pos:"6;7;-10;-5",label:"(b) Zipfian",S:"S = (6, 7, −10, −5)"}];
  let maxError=0;
  const data=panels.map(w=>P.map(p=>B.map(bpk=>{
    const budget=p*bpk/8;
    const get=alg=>{let a=rows.filter(r=>r.workload===w.id&&r.algorithm===alg&&+r.partition_size===p&&+r.budget_bytes===budget&&+r.nominal_bpk===bpk);if(a.length!==1)throw Error("Missing/duplicate row");return a[0]};
    const j=get(w.method),b=get("OptimizedBloom"),o=get("Oracle");
    if(j.positions!==w.pos||[j,b,o].some(r=>+r.false_negatives!==0||r.query_partition_pairs!==o.query_partition_pairs||r.queries!==o.queries||r.unique_stored!==o.unique_stored))throw Error("Mismatched conditions");
    const oracle=+o.pruning_pct, ceiling=+j.exact_joint_pruning_pct, actual=+j.pruning_pct, bloom=+b.pruning_pct, ndv=+j.mean_token_ndv, full=+b.mean_token_ndv, sat=+j.mean_saturation_pct, bsat=+b.mean_saturation_pct;
    const v={p,bpk,budget,oracle,ceiling,actual,bloom,projection:oracle-ceiling,hashing:ceiling-actual,bloomLoss:oracle-bloom,ndv,full,ratio:100*ndv/full,sat,bsat,h:+b.bloom_k};
    if(Object.values(v).some(x=>!Number.isFinite(x))||actual>ceiling+1e-8||ceiling>oracle+1e-8||bloom>oracle+1e-8)throw Error("Invalid bounds");
    const c=checks.filter(r=>r.workload===w.id&&r.positions===w.pos&&+r.partition_size===p&&+r.bits_per_key===bpk&&+r.budget_bytes===budget);
    if(c.length!==1)throw Error("Companion mismatch");
    for(const [k,x] of Object.entries({oracle_pct:oracle,jcm_ceiling_pct:ceiling,actual_jcm_pct:actual,optimized_bloom_pct:bloom,projection_loss_pp:v.projection,hashing_loss_pp:v.hashing,bloom_loss_pp:v.bloomLoss,jcm_minus_bloom_pp:actual-bloom,mean_projected_ndv:ndv,mean_full_key_ndv:full,projected_ndv_ratio_pct:v.ratio,jcm_saturation_pct:sat,bloom_saturation_pct:bsat,bloom_k:v.h})){const e=Math.abs(+c[0][k]-x);if(!Number.isFinite(e)||e>1e-7)throw Error("Companion field "+k);maxError=Math.max(e,maxError)}
    return v;
  })));
  const C={ink:"#202832",muted:"#53616C",grid:"#E2E6E9",j:"#087E75",b:"#3E679C",h:"#E6AD64",p:"#AEBDCC",c:"#A66E23",z:"#8055A6"};
  const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const tx=(x,y,s,a="")=>`<text x="${x}" y="${y}" ${a}>${esc(s)}</text>`;
  const rect=(x,y,w,h,fill,a="")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${a}/>`;
  const line=(x,y,X,Y,c=C.ink,a="")=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" ${a}/>`;
  const fmt=v=>v.toFixed(1), files={};
  function frame(name,title,H){
    const a=[`<svg xmlns="http://www.w3.org/2000/svg" width="154mm" height="${(154*H/900).toFixed(4)}mm" viewBox="0 0 900 ${H}" role="img"><title>${esc(title)}</title>`,rect(0,0,900,H,"#FFFFFF"),`<g font-family="DejaVu Sans, Arial, sans-serif" font-size="17" fill="${C.ink}" text-anchor="middle">`];
    return {a,save(){files[name+".svg"]=a.concat("</g></svg>").join("\n")+"\n"}};
  }
  function heading(a,x,i){a.push(tx(x,24,panels[i].label,'font-size="21" font-weight="600"'),tx(x,46,panels[i].S,`font-size="16" fill="${C.muted}"`))}
  function key(a,x,y,label,color,kind="bar"){if(kind==="bar")a.push(rect(x,y-13,24,15,color));else {const dash=kind==="bloom"?'stroke-dasharray="8 5"':kind==="oracle"?'stroke-dasharray="3 4"':kind==="ceiling"?'stroke-dasharray="10 4 2 4"':kind==="purple"?'stroke-dasharray="3 4"':"";a.push(line(x,y-5,x+26,y-5,color,`stroke-width="3" ${dash}`));if(kind==="joint")a.push(`<circle cx="${x+13}" cy="${y-5}" r="4" fill="${color}"/>`);if(kind==="purple")a.push(rect(x+9,y-9,8,8,color))}a.push(tx(x+33,y,label,'text-anchor="start" font-size="16"'))}
  function axes(a,x0,y0,w,h,labels,ylab,showY=true){
    const y=v=>+(y0+h-h*v/100).toFixed(4), x=i=>+(x0+20+i*(w-40)/(labels.length-1)).toFixed(4);
    for(let v=0;v<=100;v+=20){a.push(line(x0,y(v),x0+w,y(v),C.grid));if(showY)a.push(tx(x0-10,y(v)+5,`${v}%`,'text-anchor="end" font-size="16"'))}
    a.push(line(x0,y(0),x0+w,y(0),C.muted));
    labels.forEach((v,i)=>a.push(tx(x(i),y(0)+25,v,'font-size="16"')));
    if(ylab)a.push(tx(x0-63,y0+h/2,ylab,`transform="rotate(-90 ${x0-63} ${y0+h/2})" font-size="17"`));
    return {x,y};
  }
  function curve(a,ax,vals,c,kind="joint",markers=true){
    const dash=kind==="bloom"?'stroke-dasharray="8 5"':kind==="oracle"?'stroke-dasharray="3 4"':kind==="ceiling"?'stroke-dasharray="10 4 2 4"':kind==="purple"?'stroke-dasharray="3 4"':"";
    a.push(`<polyline points="${vals.map((v,i)=>`${ax.x(i)},${ax.y(v)}`).join(" ")}" fill="none" stroke="${c}" stroke-width="2.8" ${dash}/>`);
    if(markers)vals.forEach((v,i)=>{const x=ax.x(i),y=ax.y(v);if(kind==="purple"||kind==="bloom")a.push(rect(x-4,y-4,8,8,c,'stroke="#FFFFFF" stroke-width="1"'));else a.push(`<circle cx="${x}" cy="${y}" r="4.5" fill="${c}" stroke="#FFFFFF" stroke-width="1"/>`)});
  }
  // 2.4: fixed anchor, horizontal bars with exact boundary and Oracle marker.
  {
    const {a,save}=frame("performance_decomposition","Decomposition of pruning performance",324);
    panels.forEach((p,i)=>{
      const x0=105+i*445,w=310,x=v=>+(x0+w*v/100).toFixed(4),d=data[i][2][0];
      heading(a,x0+w/2,i);
      for(const v of [0,25,50,75,100]){a.push(line(x(v),88,x(v),215,C.grid),tx(x(v),238,`${v}%`,'font-size="16"'))}
      a.push(tx(x0-9,120,"Joint CM",'text-anchor="end" font-size="16"'),tx(x0-9,179,"Bloom",'text-anchor="end" font-size="16"'));
      [[100,[[d.actual,C.j],[d.hashing,C.h],[d.projection,C.p]]],[159,[[d.bloom,C.b],[d.bloomLoss,C.h]]]].forEach(([y,parts])=>{let offset=0;for(const [v,c] of parts){a.push(rect(x(offset),y,x(offset+v)-x(offset),39,c));if(v>=10){const narrow=x(offset+v)-x(offset)<40;if(narrow)a.push(tx(x(offset+v)-4,y+53,fmt(v),`text-anchor="end" font-size="16" fill="${C.ink}"`));else a.push(tx(x(offset+v/2),y+25,fmt(v),`font-size="16" fill="${[C.j,C.b].includes(c)?"#FFFFFF":C.ink}"`));}offset+=v}});
      a.push(line(x(d.ceiling),82,x(d.ceiling),143,C.c,'stroke-width="2" stroke-dasharray="5 3"'),tx(x(d.ceiling)-3,75,`Ceiling ${d.ceiling.toFixed(2)}%`,`text-anchor="end" font-size="16" fill="${C.c}"`),line(x(d.oracle),89,x(d.oracle),204,C.ink,'stroke-width="1.7" stroke-dasharray="3 4"'),tx(x(d.oracle),217,`Oracle ${d.oracle.toFixed(2)}%`,'text-anchor="end" font-size="16"'));
    });
    a.push(tx(450,263,"Pruning rate (%) / loss (pp)",'font-size="18"'));
    key(a,42,298,"Actual Joint CM",C.j);key(a,260,298,"Optimized Bloom",C.b);key(a,482,298,"Hashing loss",C.h);key(a,674,298,"Projection loss",C.p);save();
  }
  // 2.5: budget sweep at P=8000, exact ceiling and Oracle invariant.
  {
    const {a,save}=frame("memory_budget_performance_limits","Pruning performance and limits across memory budgets",439);
    panels.forEach((p,i)=>{
      const x0=84+i*440,w=356,d=data[i][2],ax=axes(a,x0,65,w,254,B.map(b=>b.toFixed(3)),i===0?"Pruning rate (%)":"",i===0);
      heading(a,x0+w/2,i);const q=d[0];
      if(d.some(v=>Math.abs(v.oracle-q.oracle)>1e-7||Math.abs(v.ceiling-q.ceiling)>1e-7))throw Error("Budget-dependent ceiling");
      a.push(rect(ax.x(0),ax.y(q.oracle),ax.x(3)-ax.x(0),ax.y(q.ceiling)-ax.y(q.oracle),C.p,'opacity="0.48"'));
      a.push(`<polygon points="${ax.x(0)},${ax.y(q.ceiling)} ${ax.x(3)},${ax.y(q.ceiling)} ${d.map((v,k)=>`${ax.x(k)},${ax.y(v.actual)}`).reverse().join(" ")}" fill="${C.h}" opacity="0.48"/>`);
      curve(a,ax,d.map(v=>v.oracle),C.ink,"oracle",false);curve(a,ax,d.map(v=>v.ceiling),C.c,"ceiling",false);curve(a,ax,d.map(v=>v.actual),C.j);curve(a,ax,d.map(v=>v.bloom),C.b,"bloom");
    });
    a.push(tx(450,371,"Nominal bitmap budget (bits per key)",'font-size="18"'));
    key(a,42,399,"Actual Joint CM",C.j,"joint");key(a,300,399,"Optimized Bloom",C.b,"bloom");key(a,597,399,"Oracle",C.ink,"oracle");
    key(a,42,425,"Exact joint pruning ceiling",C.c,"ceiling");key(a,392,425,"Hashing loss",C.h);key(a,642,425,"Projection loss",C.p);save();
  }
  // 2.6: partition sweep at BPK .512.
  {
    const {a,save}=frame("partition_size_information_loss","Projection and hashing loss across partition sizes",420);
    panels.forEach((p,i)=>{
      const x0=84+i*440,w=356,d=data[i].map(r=>r[0]),ax=axes(a,x0,65,w,254,["500","2K","8K","32K","128K"],i===0?"Pruning rate (%) / loss (pp)":"",i===0);
      heading(a,x0+w/2,i);
      d.forEach((v,k)=>{let offset=0;for(const [n,c] of [[v.actual,C.j],[v.hashing,C.h],[v.projection,C.p]]){a.push(rect(ax.x(k)-24,ax.y(offset+n),48,ax.y(offset)-ax.y(offset+n),c,'stroke="#FFFFFF" stroke-width="0.7"'));if(n>=8){let ly=(ax.y(offset)+ax.y(offset+n))/2+5;if(c===C.j&&ax.y(v.bloom)>=ly-14&&ax.y(v.bloom)<=ly+4)ly=Math.min(ax.y(0)-6,ax.y(v.bloom)+20);a.push(tx(ax.x(k),ly,fmt(n),`font-size="16" fill="${c===C.j?"#FFFFFF":C.ink}"`));}offset+=n}});
      // Draw baseline last, with no markers so values remain readable.
      curve(a,ax,d.map(v=>v.bloom),C.b,"bloom",false);
    });
    a.push(tx(450,371,"Partition size (keys)",'font-size="18"'));
    key(a,42,405,"Actual Joint CM",C.j);key(a,260,405,"Optimized Bloom",C.b,"bloom");key(a,482,405,"Hashing loss",C.h);key(a,674,405,"Projection loss",C.p);save();
  }
  // 2.7: data-side diagnostics, same scales, distinct marker shapes.
  {
    const {a,save}=frame("projected_ndv_bitmap_saturation","Projected cardinality and bitmap saturation",420);
    const d=data.map(m=>m.map(r=>r[0])),labels=["500","2K","8K","32K","128K"];
    a.push(tx(262,26,"(a) Projected NDV ratio",'font-size="21" font-weight="600"'),tx(702,26,"(b) Mean bitmap saturation",'font-size="21" font-weight="600"'));
    const l=axes(a,84,53,356,266,labels,"Percentage (%)",true),r=axes(a,524,53,356,266,labels,"",false);
    if(d[0].some((v,i)=>Math.abs(v.bsat-d[1][i].bsat)>1e-7))throw Error("Inconsistent Bloom saturation");
    curve(a,l,d[0].map(v=>v.ratio),C.j);curve(a,l,d[1].map(v=>v.ratio),C.z,"purple");curve(a,r,d[0].map(v=>v.bsat),C.b,"bloom",false);curve(a,r,d[0].map(v=>v.sat),C.j);curve(a,r,d[1].map(v=>v.sat),C.z,"purple");
    a.push(tx(450,370,"Partition size (keys)",'font-size="18"'));key(a,44,405,"Uniform-selected Joint CM",C.j,"joint");key(a,360,405,"Zipfian-selected Joint CM",C.z,"purple");key(a,686,405,"Optimized Bloom",C.b,"bloom");save();
  }
  return {files,verification:{rows:rows.length,triples:checks.length,maxError,figures:Object.keys(files)}};
}
const [raw,companion,out]=process.argv.slice(2);if(!raw||!companion||!out)throw Error('Provide raw CSV, derived CSV, output directory');
function pinned(path,sha){const b=readFileSync(path);const actual=createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');if(actual!==sha)throw Error('Archived blob mismatch: '+path+' (check checkout line endings)');return b.toString('utf8')}
const result=render(pinned(raw,'f1be4f4024a44d19d87e8b4d3c823ad16b503470'),pinned(companion,'cf51d290649d76aecfda4da387bcbfe294b780eb'));mkdirSync(out,{recursive:true});for(const [name,svg] of Object.entries(result.files))writeFileSync(join(out,name),svg);console.log(JSON.stringify(result.verification));
