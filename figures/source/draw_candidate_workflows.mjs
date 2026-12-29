// Reproducible, editable conceptual illustration for Section 3.2.2.
// Node.js 18+: node draw_candidate_workflows.mjs [output.svg]
// No empirical data; workflow semantics follow the bilingual Section 3.2 draft.
import {writeFileSync} from 'node:fs';
const W=900,H=739,C={ink:'#202832',muted:'#53616C',grid:'#E2E6E9',border:'#AEBDCC',paper:'#FFFFFF',neutral:'#F7F9FA',ai:'#087E75',feedback:'#8055A6'};
const a=[`<svg xmlns="http://www.w3.org/2000/svg" width="154mm" height="${(154*H/W).toFixed(4)}mm" viewBox="0 0 ${W} ${H}" role="img"><title>AI-guided candidate generation and feedback patterns</title>`,`<rect x="0" y="0" width="${W}" height="${H}" fill="${C.paper}"/>`,`<g font-family="DejaVu Sans, Arial, sans-serif" font-size="18" fill="${C.ink}" text-anchor="middle">`];
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function text(x,y,s,opts=''){a.push(`<text x="${x}" y="${y}" ${opts}>${esc(s)}</text>`)}
function node(x,y,w,h,labels,kind='normal'){
 const fill=kind==='ai'?C.ai:kind==='result'?C.paper:C.neutral,stroke=kind==='ai'?C.ai:kind==='result'?C.ink:C.border;
 a.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="${kind==='result'?1.8:1.3}"/>`);
 const ls=Array.isArray(labels)?labels:[labels];ls.forEach((s,i)=>text(x+w/2,y+h/2+6+(i-(ls.length-1)/2)*19,s,`font-size="18" fill="${kind==='ai'?C.paper:C.ink}"`));
}
function arrow(ps,feedback=false){
 const col=feedback?C.feedback:C.muted; const [x,y]=ps.at(-1),[p,q]=ps.at(-2),len=Math.hypot(x-p,y-q),dx=(x-p)/len,dy=(y-q)/len;
 const base=[x-dx*8,y-dy*8],tip=[x,y],l=[base[0]-dy*3.7,base[1]+dx*3.7],r=[base[0]+dy*3.7,base[1]-dx*3.7];
 a.push(`<polyline points="${ps.map(v=>v.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="1.7" ${feedback?'stroke-dasharray="6 4"':''}/>`);
 a.push(`<polygon points="${[tip,l,r].map(v=>v.map(n=>+n.toFixed(3)).join(',')).join(' ')}" fill="${col}"/>`);
}
const head=(x,y,s)=>text(x,y,s,'font-size="21" font-weight="bold" text-anchor="start"');
const note=(x,y,s)=>text(x,y,s,`font-size="16" fill="${C.muted}"`);
const down=(x,y,Y)=>arrow([[x,y],[x,Y]]);
// Aligned panels; the top row has no evaluation-driven feedback.
a.push(`<line x1="450" y1="10" x2="450" y2="685" stroke="${C.grid}" stroke-width="1.3"/>`,`<line x1="12" y1="337" x2="888" y2="337" stroke="${C.grid}" stroke-width="1.3"/>`);
head(24,28,'(a) Direct generation');
node(99,50,252,38,'Task specification');node(99,105,252,38,'AI generation','ai');node(99,160,252,38,'Proposed design','result');
down(225,88,105);down(225,143,160);note(225,237,'Validation or testing may follow;');note(225,258,'no feedback-driven generation.');
head(474,28,'(b) Generate-evaluate-select');
node(549,50,252,38,'Task specification');node(549,105,252,38,'AI generation','ai');node(549,160,252,38,'Finite candidate pool');node(549,215,252,38,'Validate and evaluate');node(549,270,252,38,'Best observed design','result');
for(const y of [88,143,198,253])down(675,y,y+17);
// Iterative refinement: optional external assessment or model critique; stopping branch.
head(24,369,'(c) Iterative refinement');
node(35,392,210,42,'Task specification');node(35,454,210,42,'AI generate / revise','ai');node(35,516,210,42,'Candidate');node(35,578,210,42,'Evaluate / critique');node(285,578,145,42,['Returned','design'],'result');
for(const y of [434,496,558])down(140,y,y+20);
arrow([[245,599],[285,599]]);text(265,588,'Stop','font-size="16" fill="#53616C"');
arrow([[140,620],[140,656],[15,656],[15,475],[35,475]],true);text(86,676,'Feedback','font-size="16" fill="#8055A6"');
// Population-oriented search; evaluated population can yield a result or parents.
head(474,369,'(d) Evolutionary search');
node(485,392,210,42,'Candidate population');node(485,454,210,42,'Fitness evaluation');node(735,454,145,42,['Best observed','design'],'result');node(485,516,210,42,'Select parents');node(485,578,210,42,'AI-generated variants','ai');node(485,640,210,42,'Update population');
for(const y of [434,496,558,620])down(590,y,y+20);
arrow([[695,475],[735,475]]);text(715,464,'Stop','font-size="16" fill="#53616C"');
arrow([[485,661],[465,661],[465,413],[485,413]],true);
// A shared legend avoids color-only encoding.
a.push(`<line x1="12" y1="699" x2="888" y2="699" stroke="${C.grid}" stroke-width="1.3"/>`);
arrow([[105,721],[142,721]]);text(152,727,'Forward flow','font-size="17" text-anchor="start"');arrow([[455,721],[492,721]],true);text(502,727,'Feedback / next round','font-size="17" text-anchor="start"');
a.push('</g></svg>');writeFileSync(process.argv[2]||'candidate_generation_feedback.svg',a.join('\n')+'\n');
