export type LessonVisual = {
  kind: 'flow' | 'comparison' | 'fraction' | 'number_line';
  title: string; caption: string; labels: string[]; values: number[];
};
export function validVisual(v: any): v is LessonVisual {
  if (!v || !['flow','comparison','fraction','number_line'].includes(v.kind) || typeof v.title !== 'string' || !v.title.trim() || v.title.length > 100 || typeof v.caption !== 'string' || v.caption.length < 20 || v.caption.length > 500 || !Array.isArray(v.labels) || v.labels.length > 6 || v.labels.some((s: any) => typeof s !== 'string' || !s.trim() || s.length > 80) || !Array.isArray(v.values) || v.values.some((n: any) => !Number.isFinite(n))) return false;
  if (v.kind === 'flow' || v.kind === 'comparison') return v.labels.length >= 2 && v.values.length === 0;
  if (v.kind === 'fraction') return [2,4].includes(v.values.length) && v.values.every(Number.isInteger) && [0,...(v.values.length===4?[2]:[])].every(i=>v.values[i+1]>=2 && v.values[i+1]<=12 && v.values[i]>=0 && v.values[i]<=v.values[i+1]);
  return v.values.length >= 3 && v.values.length <= 6 && v.values[0] < v.values[1] && v.values[1]-v.values[0] <= 20 && v.values.slice(2).every((n: number) => n >= v.values[0] && n <= v.values[1]) && (v.labels.length === 0 || v.labels.length === v.values.length-2) && v.labels.every((label: string) => label.length <= 18);
}
export const ORGANISM_ATLAS_URL = 'https://www.nextclasses.in/lesson-visuals/food-chain-organisms-v1.png';
function organism(label: string) {
 if (/grasshopper|टिड्डा/i.test(label)) return 1;
 if (/\bgrass\b|घास/i.test(label)) return 0;
 if (/\bfrog\b|मेंढक/i.test(label)) return 2;
 if (/\bsnake\b|साँप|सांप/i.test(label)) return 3;
 return -1;
}
// A model may supply numeric point labels and point values without separate axis bounds.
// Normalize only when every label independently confirms its supplied numeric point.
export function normalizeVisual(v: any): any {
 if (v?.kind !== 'number_line' || !Array.isArray(v.labels) || !Array.isArray(v.values) || v.labels.length !== v.values.length || v.labels.length < 1 || v.labels.length > 4) return v;
 const points = v.labels.map((label: any) => {
  if (typeof label !== 'string' || !/^[+-]?\d+(?:\.\d+)?(?:\/\d+)?$/.test(label.trim())) return NaN;
  const [a,b] = label.trim().split('/').map(Number); return b===undefined?a:a/b;
 });
 if (points.some((n: number,i: number) => !Number.isFinite(n) || !Number.isFinite(v.values[i]) || Math.abs(n-v.values[i])>0.01)) return v;
 const min=Math.floor(Math.min(...points))-1,max=Math.ceil(Math.max(...points))+1;
 if (max-min>20) return v;
 return {...v,values:[min,max,...points]};
}
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function text(label: string, x: number, y: number, width = 20) {
 const words=label.split(/\s+/), lines:string[]=[];let line='';
 for(const word of words){if(line.length+word.length>width&&line){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);
 return `<text x="${x}" y="${y}" text-anchor="middle" font-size="15" font-family="Arial,sans-serif" fill="#14233f">${lines.slice(0,5).map((s,i)=>`<tspan x="${x}" dy="${i?19:0}">${esc(s)}</tspan>`).join('')}</text>`;
}
// Only trusted geometric templates and escaped text are rendered. No URLs or raw SVG from the model.
export function lessonVisualSVG(v: LessonVisual) {
 if(!validVisual(v))return '';
 let shapes='';
 if(v.kind==='flow'||v.kind==='comparison'){
  const count=v.labels.length,cols=Math.min(count,3),rows=Math.ceil(count/cols),w=180,h=160;
  const pos=v.labels.map((_,i)=>({x:40+(i%cols)*225,y:35+Math.floor(i/cols)*220}));
  shapes=v.labels.map((label,i)=>{const {x,y}=pos[i];return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${i%2?'#e1f6fb':'#fff0dc'}" stroke="#247b94" stroke-width="2"/>`+(organism(label)>=0?`<svg x="${x+45}" y="${y+8}" width="90" height="90" viewBox="${organism(label)%2*627} ${Math.floor(organism(label)/2)*627} 627 627" overflow="hidden"><use href="#nc-organism-atlas"/></svg>`:'')+text(label,x+w/2,y+(organism(label)>=0?115:40),19);}).join('');
  if(v.kind==='flow') shapes+=pos.slice(0,-1).map((p,i)=>{const q=pos[i+1];return q.y===p.y?`<path d="M${p.x+w+4},${p.y+h/2} H${q.x-10}" stroke="#d16914" stroke-width="3" marker-end="url(#nc-lesson-arrow)"/>`:`<path d="M${p.x+w/2},${p.y+h+3} V${p.y+h+24} H${q.x+w/2} V${q.y-9}" fill="none" stroke="#d16914" stroke-width="3" marker-end="url(#nc-lesson-arrow)"/>`;}).join('');
  return wrap(v,shapes,rows*220+10);
 }
 if(v.kind==='fraction'){
  const count=v.values.length/2;
  for(let row=0;row<count;row++) {
   const [n,d]=v.values.slice(row*2,row*2+2),w=600/d,y=35+row*120;
   shapes+=Array.from({length:d},(_,i)=>`<rect x="${60+i*w}" y="${y}" width="${w}" height="60" fill="${i<n?'#27a7c1':'#ffffff'}" stroke="#14233f" stroke-width="2"/>`).join('')+text(`${n}/${d}: ${n} of ${d} equal parts shaded`,360,y+88,50);
  }
  return wrap(v,shapes,count*120+20);
 }
 const [min,max,...points]=v.values,toX=(n:number)=>60+(n-min)/(max-min)*600;
 shapes='<path d="M60,130 H660" stroke="#14233f" stroke-width="3"/>';
 const step=Math.max(1,Math.ceil((max-min)/10));
 const ticks=[min,...Array.from({length:Math.floor((max-min)/step)},(_,i)=>min+(i+1)*step).filter(n=>n<max),max];
 shapes+=ticks.map(n=>`<path d="M${toX(n)},123 V137" stroke="#14233f" stroke-width="2"/>`+text(String(n),toX(n),160,10)).join('');
 shapes+=points.map((n,i)=>`<circle cx="${toX(n)}" cy="130" r="7" fill="${i%2?'#d16914':'#027e9c'}"/><path d="M${toX(n)},120 V${55+i*30}" stroke="#027e9c" stroke-width="2"/>`+text(v.labels[i]||String(n),toX(n),35+i*30,24)).join('');
 return wrap(v,shapes,200);
}
function wrap(v: LessonVisual, shapes: string, h: number) {
 return `<svg xmlns="http://www.w3.org/2000/svg" class="nc-lesson-diagram" width="100%" viewBox="0 0 720 ${h}" role="img" aria-label="${esc(v.title)}"><title>${esc(v.title)}</title><defs>${shapes.includes('#nc-organism-atlas') ? `<image id="nc-organism-atlas" href="${ORGANISM_ATLAS_URL}" width="1254" height="1254"/>` : ''}<marker id="nc-lesson-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="#d16914"/></marker></defs><rect width="720" height="${h}" rx="16" fill="#f8fbff"/>${shapes}</svg>`;
}
