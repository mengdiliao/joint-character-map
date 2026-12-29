// Section 2.4 thesis figures, adapted from charmap_explore/scripts/plot_preliminary_character_selection.mjs.
// Node.js 18+, no third-party packages. Usage:
// node plot_character_selection.mjs /path/to/partitions.csv /path/to/proposal_results.csv /path/to/position_budget_sensitivity.csv /output/directory
// Reads pinned archive blobs only; does not execute experiments.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
function render(profileText, proposalText, sweepText) {
  function parse(text){
    const records=[];let row=[],field="",quoted=false;
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}
      else if(c===","&&!quoted){row.push(field);field="";}
      else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&text[i+1]==="\n")i++;row.push(field);if(row.some(v=>v!==""))records.push(row);row=[];field="";}
      else field+=c;
    }
    if(quoted)throw Error("Unterminated quoted CSV field");
    if(field||row.length){row.push(field);records.push(row);}
    const header=records.shift();
    return records.map(r=>{if(r.length!==header.length)throw Error("CSV width mismatch");return Object.fromEntries(header.map((h,i)=>[h,r[i]]));});
  }
  const profile=parse(profileText),proposals=parse(proposalText),sweep=parse(sweepText);
  if(profile.length!==10||proposals.length!==48||sweep.length!==322)throw Error("Archive dimensions");
  const sizes=[500,2000,8000,32000,128000], work=["uniform","zipf"], titles=["(a) Uniform","(b) Zipfian"], types=["pair","four"];
  const one=(rs,f)=>{const a=rs.filter(f);if(a.length!==1)throw Error("Missing/duplicate record");return a[0]};
  const p=(t,n)=>one(profile,r=>r.tuple===t&&+r.partition_size===n);
  const anchor=(w,alg,n=8000)=>one(sweep,r=>r.workload===w&&r.algorithm===alg&&+r.partition_size===n&&+r.nominal_bpk===.512);
  const ceilings=work.map(w=>types.map(t=>sizes.map(n=>+p(t,n)[w+"_exact_pruning_pct"])));
  for(const w of work)for(const n of sizes){
    const r=anchor(w,"ReferenceJointCM",n),d=p("four",n);
    if(r.positions!=="0;1;-2;-1"||+r.false_negatives!==0||r.exact_joint_pruning_pct!==d[w+"_exact_pruning_pct"]||r.mean_token_ndv!==d.ndv_mean||+r.partitions!==+d.partitions)throw Error("Profile mismatch");
  }
  if(ceilings.some(w=>w[0].some((v,i)=>v>w[1][i])))throw Error("Nested ceiling bound");
  const random=proposals.filter(r=>r.group==="Random"&&r.positions.split(";").length===4&&+r.partition_size===8000&&+r.budget_bytes===512);
  const ids=[...new Set(random.map(r=>r.proposal_id))].sort();
  if(ids.length!==8||random.length!==16)throw Error("Expected eight matched candidates");
  const baselines=work.map(w=>anchor(w,"OptimizedBloom")), refs=work.map(w=>anchor(w,"ReferenceJointCM"));
  function verify(r,i){const b=baselines[i];if(+r.false_negatives!==0||+r.budget_bytes!==512||+r.nominal_bpk!==.512||+r.partition_size!==8000||+r.query_partition_pairs!==+b.query_partition_pairs||+r.unique_stored!==+b.unique_stored||+r.queries!==+b.queries||+r.global_positive!==+b.global_positive)throw Error("Inconsistent anchor conditions")}
  baselines.forEach(verify);refs.forEach(verify);
  const candidates=[{id:"Reference",positions:refs[0].positions,scores:refs.map(r=>+r.pruning_pct)},...ids.map(id=>{const rs=work.map(w=>one(random,r=>r.proposal_id===id&&r.workload===w));rs.forEach(verify);if(rs[0].positions!==rs[1].positions)throw Error("Position mismatch");return {id,positions:rs[0].positions,scores:rs.map(r=>+r.pruning_pct)}})];
  const bloom=baselines.map(r=>+r.pruning_pct);
  if([...ceilings.flat(2),...candidates.flatMap(r=>r.scores),...bloom].some(v=>!Number.isFinite(v)||v<0||v>100))throw Error("Invalid score");
  return {files:draw(ceilings,candidates,bloom),summary:{ceilings,candidates,bloom,profileMatches:10,randomRows:16,wins:bloom.map((v,i)=>candidates.slice(1).filter(c=>c.scores[i]>v).length),ndvRatio:+p("four",8000).ndv_mean/+p("pair",8000).ndv_mean}};
}
function draw(ceilings,candidates,bloom) {
  const C={ink:"#202832",muted:"#53616C",grid:"#E2E6E9",j:"#087E75",b:"#3E679C",c:"#A66E23",z:"#8055A6",ref:"#808080"};
  const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const tx=(x,y,s,a="")=>`<text x="${x}" y="${y}" ${a}>${esc(s)}</text>`;
  const rect=(x,y,w,h,fill,a="")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${a}/>`;
  const line=(x,y,X,Y,c=C.ink,a="")=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" ${a}/>`;
  const titles=["(a) Uniform","(b) Zipfian"],labels=["500","2K","8K","32K","128K"],files={};
  function frame(name,title,H){
    const a=[`<svg xmlns="http://www.w3.org/2000/svg" width="154mm" height="${(154*H/900).toFixed(4)}mm" viewBox="0 0 900 ${H}" role="img"><title>${esc(title)}</title>`,rect(0,0,900,H,"#FFFFFF"),`<g font-family="DejaVu Sans, Arial, sans-serif" font-size="17" fill="${C.ink}" text-anchor="middle">`];
    return {a,save(){files[name+".svg"]=a.concat("</g></svg>").join("\n")+"\n"}};
  }
  function mark(a,x,y,k){if(k===0)a.push(rect(x-4,y-4,8,8,C.z,'stroke="#FFFFFF" stroke-width="1"'));else a.push(`<circle cx="${x}" cy="${y}" r="4.5" fill="${C.c}" stroke="#FFFFFF" stroke-width="1"/>`)}
  {
    const {a,save}=frame("character_count_ceiling","Impact of character count on the Joint CM ceiling",410);
    ceilings.forEach((sets,i)=>{
      const x0=84+i*440,w=356,top=53,h=266,x=j=>x0+20+j*(w-40)/4,y=v=>+(top+h-h*v/60).toFixed(4);
      a.push(tx(x0+w/2,26,titles[i],'font-size="21" font-weight="600"'));
      for(let v=0;v<=60;v+=10){a.push(line(x0,y(v),x0+w,y(v),C.grid));if(i===0)a.push(tx(x0-10,y(v)+5,`${v}%`,'text-anchor="end" font-size="16"'))}
      a.push(line(x0,y(0),x0+w,y(0),C.muted));labels.forEach((v,j)=>a.push(tx(x(j),344,v,'font-size="16"')));
      sets.forEach((vals,k)=>{
        const c=k===0?C.z:C.c;
        a.push(`<polyline points="${vals.map((v,j)=>`${x(j)},${y(v)}`).join(" ")}" fill="none" stroke="${c}" stroke-width="2.8" ${k===0?'stroke-dasharray="6 4"':""}/>`);
        vals.forEach((v,j)=>mark(a,x(j),y(v),k));
      });
      // Only label the anchor used in the text, not every small near-zero value.
      sets.forEach((vals,k)=>{const v=vals[2];a.push(tx(x(2)+(k===0?-8:9),y(v)-(k===0?17:10),v.toFixed(2)+"%",`text-anchor="${k===0?"end":"start"}" font-size="16" fill="${k===0?C.z:C.c}"`))});
    });
    a.push(tx(21,186,"Exact joint pruning ceiling (%)",'transform="rotate(-90 21 186)" font-size="17"'),tx(482,370,"Partition size (keys)",'font-size="18"'));
    a.push(line(155,393,185,393,C.z,'stroke-width="2.8" stroke-dasharray="6 4"'));mark(a,170,393,0);
    a.push(tx(194,398,"2 positions (0, −1)",'text-anchor="start" font-size="17"'));
    a.push(line(465,393,495,393,C.c,'stroke-width="2.8"'));mark(a,480,393,1);
    a.push(tx(504,398,"4 positions (0, 1, −2, −1)",'text-anchor="start" font-size="17"'));save();
  }
  {
    const {a,save}=frame("character_position_selection","Impact of character position selection",560);
    const top=81,step=42,barH=25,bottom=top+8*step+barH+8,w=287;
    a.push(tx(15,61,"Character positions",'text-anchor="start" font-size="16" font-weight="600"'));
    candidates.forEach((d,j)=>{const y=top+j*step;a.push(tx(15,y+17,"("+d.positions.replaceAll(";",", ").replaceAll("-","−")+")",'text-anchor="start" font-size="16"'));if(j===0)a.push(tx(15,y+34,"Reference",'text-anchor="start" font-size="14" fill="#53616C"'))});
    titles.forEach((title,i)=>{
      const x0=194+i*358,x=v=>+(x0+w*v/25).toFixed(4),b=bloom[i];
      a.push(tx(x0+w/2,26,title,'font-size="21" font-weight="600"'),tx(x0+w/2,48,"Bloom: "+b.toFixed(2)+"%",`font-size="16" fill="${C.b}"`));
      for(let v=0;v<=25;v+=5)a.push(line(x(v),top-8,x(v),bottom,C.grid),tx(x(v),bottom+24,`${v}%`,'font-size="16"'));
      candidates.forEach((d,j)=>{const y=top+j*step,v=d.scores[i];a.push(rect(x0,y,x(v)-x0,barH,j===0?C.ref:C.j))});
      a.push(line(x(b),top-8,x(b),bottom,C.b,'stroke-width="2.3" stroke-dasharray="7 4"'));
      candidates.forEach((d,j)=>{const y=top+j*step,v=d.scores[i];a.push(tx(x0+w+9,y+18,v.toFixed(2),'text-anchor="start" font-size="16"'))});
    });
    a.push(tx(516,504,"Actual pruning rate (%)",'font-size="18"'));
    a.push(rect(50,531,24,15,C.ref),tx(82,544,"Reference Joint CM",'text-anchor="start" font-size="16"'),rect(333,531,24,15,C.j),tx(365,544,"Random Joint CM",'text-anchor="start" font-size="16"'),line(622,538,652,538,C.b,'stroke-width="2.3" stroke-dasharray="7 4"'),tx(660,544,"Optimized Bloom",'text-anchor="start" font-size="16"'));save();
  }
  return files;
}
const [profile,proposals,sweep,out]=process.argv.slice(2);if(!profile||!proposals||!sweep||!out)throw Error('Provide three CSV inputs and output directory');
function pinned(path,sha){const b=readFileSync(path);const actual=createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');if(actual!==sha)throw Error('Archived blob mismatch: '+path);return b.toString('utf8')}
const result=render(pinned(profile,'e2d9855ef0e6b0312bff1d96a7be27f95c31ece7'),pinned(proposals,'988eacb67968d86ff24108a60e881876da7d7d0e'),pinned(sweep,'f1be4f4024a44d19d87e8b4d3c823ad16b503470'));mkdirSync(out,{recursive:true});for(const [name,svg] of Object.entries(result.files))writeFileSync(join(out,name),svg);console.log(JSON.stringify(result.summary));
