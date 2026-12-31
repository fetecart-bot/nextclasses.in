// Conservative checks for explicit, isolated numeric equations. Never evaluate model code.
export function arithmeticError(text: string): string | null {
 const source=text.replace(/−/g,'-').replace(/\bdivided\s+by\b/gi,'÷').replace(/\bmultiplied\s+by\b/gi,'×').replace(/(?<=\d),(?=\d{3}(?:\D|$))/g,'');
 const literal='-?\\d+(?:\\.\\d+)?(?:\\/-?\\d+(?:\\.\\d+)?)?';
 const expression=new RegExp(`(?<![\\d./])(${literal})(?:\\s*([+×*÷x])\\s*(${literal}))?\\s*(=|<|>)\\s*(${literal})(?![\\d/]|\\.\\d)`,'g');
 const value=(s:string)=>{const [a,b]=s.split('/').map(Number);return b===undefined?a:a/b;};
 for(const m of source.matchAll(expression)){
  const prefix=source.slice(0,m.index).trimEnd();
  const before=prefix.slice(-60),after=source.slice((m.index||0)+m[0].length,(m.index||0)+m[0].length+75);
  if (/\b(?:mistakenly|incorrectly|wrongly|claims?|says?|thinks?|assumes?|believes?)\b[^.!?]*$/i.test(before) || /^[^.!?]*\b(?:wrong|incorrect|false|mistake)\b/i.test(after)) continue;
  // Skip fragments of longer expressions; the independent reviewer checks these.
  if(/[+×*÷x=<>\/-]$/.test(prefix) || /\binto\s*$/i.test(prefix))continue;
  const a=value(m[1]),b=m[3]?value(m[3]):0,right=value(m[5]);
  const left=m[2]?({'+':()=>a+b,'×':()=>a*b,'*':()=>a*b,'x':()=>a*b,'÷':()=>a/b}[m[2]]!()):a;
  if(!Number.isFinite(left)||!Number.isFinite(right))return 'A numeric equation divides by zero or has an undefined value.';
  const tolerance=Number.isSafeInteger(left)&&Number.isSafeInteger(right)?0:1e-9*Math.max(1,Math.abs(left),Math.abs(right));
  let correct=m[4]==='='?Math.abs(left-right)<=tolerance:m[4]==='<'?left<right:left>right;
  const remainder=after.match(/^\s*[,;(]?\s*(?:with\s+)?remainder\s+(\d+)/i);
  if (m[4]==='=' && m[2]==='÷' && remainder && Number.isInteger(a) && Number.isInteger(b) && b>0 && Number.isInteger(right)) {
    const r=Number(remainder[1]);correct=r>=0 && r<b && a===b*right+r;
  }
  if(!correct)return `Check the explicit numeric statement: ${m[0].slice(0,120)}. Use exact values, or clearly mark a rounded result with ≈ and explain the precision.`;
 }
 return null;
}
