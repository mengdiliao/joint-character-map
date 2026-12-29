// Figure 2.3. Adapted from charmap_explore/scripts/plot_random_selected_advantage.mjs.
// Node.js 18+: node plot_pruning_advantage.mjs /path/to/position_budget_sensitivity.csv /path/to/pruning_advantage.svg
// Input: charmap_explore thesis/final-experiments, blob f1be4f4024a44d19d87e8b4d3c823ad16b503470. Does not rerun benchmarks.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
function render(csv) {
  const lines=csv.trim().split(/\r?\n/), header=lines.shift().split(",");
  const rows=lines.map(l=>{const a=l.split(",");if(a.length!==header.length)throw Error("CSV width mismatch");return Object.fromEntries(header.map((h,i)=>[h,a[i]]))});
  if(rows.length!==322)throw Error("Expected frozen 322-row benchmark");
  const sizes=[500,2000,8000,32000,128000], budgets=[.512,1.024,2.048,4.096];
  const panels=[{w:"uniform",method:"Random_Uniform",positions:"1;3;5;11",label:"(a) Uniform",x:124},{w:"zipf",method:"Random_Zipf",positions:"6;7;-10;-5",label:"(b) Zipfian",x:520}];
  const values=panels.map(p=>sizes.map(n=>budgets.map(bpk=>{
    const B=Math.round(n*bpk/8);
    const get=method=>{const a=rows.filter(r=>r.workload===p.w&&r.algorithm===method&&+r.partition_size===n&&+r.budget_bytes===B&&+r.nominal_bpk===bpk);if(a.length!==1)throw Error("Missing/duplicate pair");return a[0]};
    const j=get(p.method),f=get("OptimizedBloom");
    if(j.positions!==p.positions||+j.false_negatives!==0||+f.false_negatives!==0||j.query_partition_pairs!==f.query_partition_pairs||j.queries!==f.queries||j.unique_stored!==f.unique_stored)throw Error("Inconsistent pair");
    const v=+j.pruning_pct-+f.pruning_pct;if(!Number.isFinite(v))throw Error("Invalid score");return v;
  })));
  const limit=Math.ceil(Math.max(...values.flat(2).map(Math.abs))/5)*5;
  const stops=["#67001F","#B2182B","#D6604D","#F4A582","#FDDBC7","#F7F7F7","#D1E5F0","#92C5DE","#4393C3","#2166AC","#053061"];
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  const color=v=>{if(Math.abs(v)>limit)throw Error("Clipped data");const t=(v/limit+1)*5,i=Math.min(9,Math.floor(t)),f=t-i;return rgb(stops[i]).map((a,k)=>Math.round(a+(rgb(stops[i+1])[k]-a)*f))};
  const lum=c=>c.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
  const ink="#202832",muted="#53616C", W=82,H=43,y0=62;
  const out=['<svg xmlns="http://www.w3.org/2000/svg" width="154mm" height="70.84mm" viewBox="0 0 900 414" role="img" aria-labelledby="title desc">','<title id="title">Pruning advantage across partition sizes and bitmap budgets</title>','<desc id="desc">Two aligned heatmaps of Joint CM minus Optimized Bloom pruning rate, in percentage points. Blue positive, red negative; fixed workload-specific positions, 40 comparisons.</desc>','<rect width="900" height="414" fill="#FFFFFF"/>',`<g font-family="DejaVu Sans, Arial, sans-serif" fill="${ink}" font-size="17" text-anchor="middle">`];
  const tx=(x,y,t,attrs="")=>`<text x="${x}" y="${y}" ${attrs}>${t}</text>`;
  panels.forEach((p,k)=>{
    out.push(tx(p.x+164,24,p.label,'font-size="21" font-weight="600"'),tx(p.x+164,46,`S = (${p.positions.replaceAll(";",", ").replaceAll("-","−")})`,`fill="${muted}" font-size="17"`));
    sizes.forEach((n,i)=>{
      if(k===0)out.push(tx(p.x-10,y0+i*H+27,n.toLocaleString("en-US"),'text-anchor="end" font-size="16"'));
      budgets.forEach((b,j)=>{
        const v=values[k][i][j],c=color(v),x=p.x+j*W,y=y0+i*H,L=lum(c),dark=lum(rgb(ink));
        const fg=(1.05/(L+.05)>(L+.05)/(dark+.05))?"#FFFFFF":ink;
        out.push(`<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="rgb(${c.join(",")})" stroke="#FFFFFF" stroke-width="1.5"/>`,tx(x+W/2,y+27,`${v>0?"+":v<0?"−":""}${Math.abs(v).toFixed(1)}`,`fill="${fg}" font-size="18"`));
      });
    });
    budgets.forEach((b,j)=>out.push(tx(p.x+(j+.5)*W,299,b.toFixed(3),'font-size="16"')));
  });
  out.push(tx(18,170,"Partition size",'transform="rotate(-90 18 170)" font-size="18"'),tx(486,325,"Nominal bitmap budget (bits per key)",'font-size="18"'));
  const grad=stops.map((s,i)=>`<stop offset="${i*10}%" stop-color="${s}"/>`).join("");
  out.push(`<defs><linearGradient id="scale">${grad}</linearGradient></defs>`,tx(450,353,"Joint CM − Optimized Bloom (pp)",'font-size="17"'),'<rect x="280" y="365" width="340" height="15" fill="url(#scale)" stroke="#AEBDCC" stroke-width="0.7"/>',tx(264,377,"Bloom advantage",`text-anchor="end" fill="${muted}" font-size="16"`),tx(636,377,"Joint CM advantage",`text-anchor="start" fill="${muted}" font-size="16"`));
  for(const v of [-limit,-25,0,25,limit]){
    const x=280+(v+limit)/(2*limit)*340;
    out.push(`<path d="M${x} 380v5" stroke="${ink}" stroke-width="1"/>`,tx(x,403,v>0?`+${v}`:v<0?`−${-v}`:"0",'font-size="16"'));
  }
  out.push("</g></svg>");
  return {svg:out.join("\n")+"\n",values,limit};
}
const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('Provide input CSV and output SVG paths');
const bytes=readFileSync(input);const blob=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');if(blob!=='f1be4f4024a44d19d87e8b4d3c823ad16b503470')throw Error('Input is not the archived Git blob; check checkout line endings');
const result=render(bytes.toString('utf8'));writeFileSync(output,result.svg);console.log(JSON.stringify({pairs:result.values.flat(2).length,limit:result.limit,wins:result.values.flat(2).filter(v=>v>0).length}));
