import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { validVisual, normalizeVisual, lessonVisualSVG, type LessonVisual } from '../src/utils/lessonVisuals.ts';
import { dailyStudyMaterialHTML } from '../src/utils/dailyStudyMaterials.ts';
const visuals:LessonVisual[]=[
 {kind:'fraction',title:'Three quarters',caption:'Three of four equal parts are shaded. Each part is one quarter of the same whole.',labels:[],values:[3,4]},
 {kind:'number_line',title:'Positions on either side of zero',caption:'Negative one lies left of zero; positive one lies right of zero. The two positions are equally far from zero.',labels:['-1','+1'],values:[-3,3,-1,1]},
 {kind:'flow',title:'A food chain',caption:'The arrows point from the food to the animal that eats it, showing transfer of food energy.',labels:['Grass','Grasshopper','Frog','Snake'],values:[]},
 {kind:'comparison',title:'Biotic and abiotic',caption:'The living components and the non-living components interact in the same ecosystem.',labels:['Biotic: plants and animals','Abiotic: sunlight and water'],values:[]},
];
assert.ok(validVisual({...visuals[0],values:[1,2,2,4]}));
const inferred=normalizeVisual({...visuals[1],labels:['-3/4','-1/2','1/3','5/6'],values:[-.75,-.5,.33,.83]});assert.ok(validVisual(inferred));assert.equal(inferred.values[4],1/3);
assert.deepEqual(normalizeVisual({...visuals[1],labels:['-1','+1'],values:[-1,8]}).values,[-1,1,-1,1]);
assert.ok(validVisual(normalizeVisual({...visuals[1],labels:['-5/6','-1/4','0','1/2','2/3'],values:[]})));
assert.equal(validVisual(normalizeVisual({...visuals[1],labels:['not a number'],values:[]})),false);
assert.equal((lessonVisualSVG({...visuals[0],values:[1,2,2,4]}).match(/<rect x=/g)||[]).length,6);
for(const v of visuals){assert.ok(validVisual(v));const svg=lessonVisualSVG(v);assert.ok(svg.includes('<svg'));assert.ok(!svg.includes('NaN'));if(v.kind==='flow')assert.ok(svg.includes('food-chain-organisms-v1.png'));}
for(const values of [[4,3],[1,0],[1,13],[-1,4]])assert.equal(validVisual({...visuals[0],values}),false);
assert.equal(validVisual({...visuals[1],values:[0,0,0]}),false);
assert.equal(validVisual({...visuals[1],values:[0,5,8]}),false);
assert.equal(validVisual({...visuals[1],values:[0,100,3]}),false);
const attack={...visuals[2],labels:['<script>alert(1)</script>','<img src=x onerror=alert(1)>']};
const safe=lessonVisualSVG(attack);assert.ok(!safe.includes('<script>'));assert.ok(!safe.includes('<img'));assert.ok(safe.includes('&lt;'));
const html=dailyStudyMaterialHTML({id:'test',date:'2026-12-31',courseId:'test',courseTitle:'Test course',title:'<script>bad</script>',focus:'Safe render',lesson:['<img src=x>'],practice:['Task'],answers:['Answer'],estimatedMinutes:25,visuals},'<img src=x>');
assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));assert.equal((html.match(/<svg xmlns=/g)||[]).length,4);
writeFileSync('../../output/2026-12-31-generator-repair/Visuals-Preview.html',html);
console.log('PASS: diagram geometry bounds, correct fraction shading, labelled safe SVG, escaped text and printable download diagrams.');
