import { LessonVisual, lessonVisualSVG, validVisual } from '../utils/lessonVisuals';
export default function LessonVisuals({ visuals }: { visuals?: LessonVisual[] }) {
 return <div className="space-y-4">{(visuals || []).filter(validVisual).map((visual,i)=><figure key={i} className="rounded-xl border border-cyan-800 bg-white p-3 text-slate-900"><h5 className="font-bold text-base mb-2">{visual.title}</h5><div className="overflow-x-auto"><div className="min-w-[600px] sm:min-w-0" dangerouslySetInnerHTML={{__html:lessonVisualSVG(visual)}}/></div><figcaption className="mt-2 text-sm leading-relaxed">{visual.caption}</figcaption></figure>)}</div>;
}
