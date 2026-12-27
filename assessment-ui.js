(function(){
'use strict';
const D=globalThis.ASSESSMENT_DATA;
const Flow=globalThis.MunjidFlow;
const I=D.inventory;
const CATS=Object.fromEntries(D.cats.map(([id,name])=>[id,name]));
const GROUP_CATS=D.generalAnchor.filter(c=>c!=='res');
const AR_DIGITS='٠١٢٣٤٥٦٧٨٩';
const ar=n=>String(n).replace(/[0-9]/g,d=>AR_DIGITS[+d]);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uniq=a=>[...new Set(a)];
const state={history:[],ui:{answer:[],parked:[],text:''},openCats:new Set(),error:'',focus:true,scroll:false};

function currentModel(){return Flow.read(state.history)}
function resetUi(){state.ui={answer:[],parked:[],text:''};state.error=''}
function tag(text,on){return '<span class="tag'+(on?' on':'')+'">'+esc(text)+'</span>'}

function optionHTML(id,label,multi,selected){
 return '<button type="button" class="opt'+(multi?' multi':'')+(selected?' checked':'')+'" data-action="toggle-opt" data-id="'+esc(id)+'" aria-pressed="'+(selected?'true':'false')+'"><span>'+esc(label)+'</span></button>';
}

function renderMenu(q){
 const res=[],misc=[],byCat={};
 for(const [id,label] of q.a){
  const cat=I[id]?.cat||'special';
  if(cat==='res')res.push([id,label]);
  else if(cat==='misc'||!CATS[cat]||!GROUP_CATS.includes(cat))misc.push([id,label]);
  else (byCat[cat]=byCat[cat]||[]).push([id,label]);
 }
 let out='';
 if(res.length){
  const sel=res.filter(([id])=>state.ui.answer.includes(id)).length;
  out+='<section class="menu-section"><div class="section-title"><h3>'+esc(CATS.res||'نتائج العمل')+'</h3><span class="hint">اختر ما ينطبق · '+ar(sel)+' من '+ar(res.length)+'</span></div><div class="options two-col">'+res.map(([id,l])=>optionHTML(id,l,true,state.ui.answer.includes(id))).join('')+'</div></section>';
 }
 out+='<section class="menu-section"><div class="section-title"><h3>بقية الموضوعات</h3><span class="hint">افتحوا المجال الذي يناسبكم</span></div><div class="menu-groups">';
 for(const cat of GROUP_CATS){
  const items=byCat[cat]||[];
  if(!items.length)continue;
  const sel=items.filter(([id])=>state.ui.answer.includes(id)).length;
  const open=state.openCats.has(cat)?' open':'';
  out+='<details class="menu-group" data-cat="'+cat+'"'+open+'><summary data-action="toggle-cat" data-cat="'+cat+'">'+esc(CATS[cat]||cat)+'<small>عدد الخيارات '+ar(items.length)+(sel?' · اخترتم '+ar(sel):'')+'</small></summary><div class="menu-body"><div class="options">'+items.map(([id,l])=>optionHTML(id,l,true,state.ui.answer.includes(id))).join('')+'</div></div></details>';
 }
 out+='</div></section>';
 if(misc.length){
  const sel=misc.filter(([id])=>state.ui.answer.includes(id)).length;
  out+='<section class="menu-section"><div class="section-title"><h3>خيارات أخرى</h3><span class="hint">'+ar(sel)+' من '+ar(misc.length)+'</span></div><div class="options two-col">'+misc.map(([id,l])=>optionHTML(id,l,true,state.ui.answer.includes(id))).join('')+'</div></section>';
 }
 return out;
}

function renderQuestion(model){
 const q=model.next;
 if(!q)return '<div class="q-card"><div class="warn">تعذّر عرض السؤال التالي. أعد تحميل الصفحة للمحاولة من جديد.</div></div>';
 const isGrouped=q.key==='menu'||q.key==='generalMenu';
 let selected=state.ui.answer.filter(v=>q.a.some(o=>o[0]===v));
 if(selected.length!==state.ui.answer.length)state.ui.answer=selected;
 if(isGrouped)state.ui.parked=state.ui.parked.filter(id=>selected.includes(id));
 else state.ui.parked=[];
 const allParked=isGrouped&&selected.length>0&&state.ui.parked.length>=selected.length;
 const valid=Flow.valid(q,selected)&&!allParked;
 const reuseOk=!!(q.previous&&Flow.valid(q,q.previous.answer));
 const showText=Flow.allowsText(q.key,selected,model.safety);
 const soloLabels=(q.solo||[]).map(id=>q.a.find(o=>o[0]===id)).filter(Boolean).map(o=>o[1]);
 const hints=[];
 const last=model.hist.at(-1);
 const firstNotice=last?.menu||last?.key==='infoQ'||last?.key==='set_trust';
 const safeguards=firstNotice?model.safety.map(k=>D.safeguards[k]).filter(note=>note&&note!==q.note):[];
 if(q.multi)hints.push('يمكن اختيار أكثر من إجابة.');
 if(soloLabels.length)hints.push('تُختار «'+soloLabels.join('» أو «')+'» بمفردها.');
 if(q.sets&&q.sets.length)hints.push('الخيارات المتعارضة لا تُجمع معًا.');
 const section=q.section==='البداية'?'التشخيص المجاني':(q.section||'التشخيص المجاني');
 const opts=isGrouped?renderMenu(q):'<div class="options'+(q.a.length>4?' two-col':'')+'">'+q.a.map(([id,label])=>optionHTML(id,label,!!q.multi,selected.includes(id))).join('')+'</div>';
 let parkBox='';
 if(isGrouped&&(selected.length>1||allParked)){
  parkBox='<div class="park-box"><div class="between"><strong>الموضوعات المختارة</strong><span class="hint">أبقوا موضوعًا واحدًا على الأقل للمتابعة</span></div><span class="hint">يظهر الموضوع المؤجّل في الخلاصة دون تقييم. يمكنكم إلغاء تأجيله هنا.</span><div class="park-chips">'+selected.map(id=>{
   const on=state.ui.parked.includes(id);
   return '<button type="button" class="park-chip'+(on?' parked':'')+'" data-action="toggle-park" data-id="'+esc(id)+'" aria-pressed="'+(on?'true':'false')+'">'+(on?'إلغاء تأجيل «':'تأجيل «')+esc(I[id]?.tx||id)+'»</button>';
  }).join('')+'</div></div>';
 }
 const prevBox=q.previous?'<div class="reuse-box"><span>سبق أن اخترتم عن هذا السؤال ضمن «'+esc(q.previous.label)+'»: '+esc(q.previous.answer.map(v=>(q.a.find(o=>o[0]===v)||[v,v])[1]).join('، '))+'</span><span><button type="button" class="btn-outline" data-action="reuse"'+(reuseOk?'':' disabled')+'>استخدام الإجابة نفسها</button></span></div>':'';
 const textBox=showText?'<div class="extra-text"><label for="extra-text">وصف قصير إضافي (اختياري)</label><span class="hint" id="text-hint">تجنّبوا الأسماء والمعلومات الحساسة. سيظهر الوصف في الخلاصة.</span><textarea id="extra-text" aria-describedby="text-hint" maxlength="140" rows="2" placeholder="١٤٠ حرفًا كحدّ أقصى">'+esc(state.ui.text)+'</textarea></div>':'';
 const errBox=state.error?'<div class="warn">'+esc(state.error)+'</div>':'';
 return '<article class="q-card">'+
  '<div class="q-top"><span class="eyebrow">'+esc(section)+'</span><span class="q-step">سؤال '+ar(model.hist.length+1)+'</span></div>'+
  (q.who?'<p class="q-lead">'+esc(q.who)+'</p>':'')+
  '<h2 class="q-title" id="q-title" tabindex="-1">'+esc(q.t)+'</h2>'+
  safeguards.map(note=>'<div class="warn">'+esc(note)+'</div>').join('')+
  (q.note?'<div class="notice">'+esc(q.note)+'</div>':'')+
  (hints.length?'<p class="hint">'+esc(hints.join(' '))+'</p>':'')+
  prevBox+opts+parkBox+textBox+errBox+
  (allParked?'<div class="warn" role="status">للمتابعة، ألغوا تأجيل أحد الموضوعات أو اختاروا موضوعًا آخر.</div>':'')+
  '<div class="actions">'+
   '<div class="actions-main"><button type="button" class="btn" data-action="submit"'+(valid?'':' disabled')+'>متابعة</button>'+
   (q.defer?'<button type="button" class="btn-outline" data-action="defer">تأجيل هذا الموضوع</button>':'')+'</div>'+
   '<div class="actions-secondary">'+(state.history.length?'<button type="button" class="btn-outline" data-action="back">رجوع خطوة</button><button type="button" class="btn-link" data-action="restart">إعادة البدء</button>':'')+'</div>'+
  '</div>'+
 '</article>';
}

function groupCopy(g){
 const key=String(g.key).startsWith('price')?'price':g.key;
 const copy={
  price:{title:'يستحق تشخيصًا أعمق',body:'نوصي بمتابعة هذا الموضوع مع فريق مُنجد.'},
  review:{title:'يستحق مراجعة',body:'نقترح أن يراجع فريق مُنجد هذا الموضوع معكم ويحدد ما يمكن فحصه.'},
  ask:{title:'يحتاج إلى توضيح',body:'قد يفيد لقاء قصير لتوضيح ما ترغبون في فهمه.'},
  out:{title:'خارج نطاق التشخيص',body:'هذا الجزء خارج نطاق التشخيص التنظيمي، وقد يحتاج جهة متخصصة.'},
  later:{title:'مؤجّل باختياركم',body:'لم يُقيّم الآن، ويمكن العودة إليه لاحقًا.'},
  none:{title:'لا تظهر حاجة الآن',body:'لم تظهر حاجة إلى فحص إضافي لهذا الموضوع.'}
 };
 return copy[key]||{title:D.status[key]||key,body:g.body||''};
}

function renderSummary(model){
 const s=Flow.summary(model,{});
 const merged=new Map();
 for(const g of s.group){
  const key=String(g.key).startsWith('price')?'price':g.key;
  if(!merged.has(key))merged.set(key,{key,subjects:[]});
  merged.get(key).subjects.push(...g.subjects);
 }
 const groups=[...merged.values()].map(g=>{
  const c=groupCopy(g),key=g.key;
  const subjects=g.subjects.map(row=>{
   const issue=model.issues.find(x=>x.key===row.key);
   const rec=issue?uniq(issue.main).map(n=>D.labels[n]).filter(Boolean):[];
   const ver=issue?uniq(issue.verify).map(n=>D.labels[n]).filter(Boolean):[];
   const bits=[];
   if(row.facts&&row.facts.length)bits.push('<div class="facts">'+row.facts.map(f=>'<span>'+esc(f)+'</span>').join('')+'</div>');
   if(row.partial)bits.push(tag('يشمل جزءًا يحتاج مختصًا'));
   if(row.external&&row.external.length&&key!=='out')bits.push('<div class="warn">'+row.external.map(x=>esc(x)).join(' ')+'</div>');
   if((rec.length||ver.length)&&!['out','later','none'].includes(key)){
    const t=[];
    if(rec.length)t.push('<div><b>ما قد يساعد على الفهم</b> '+esc(rec.join('، '))+'</div>');
    if(ver.length)t.push('<div><b>قد نحتاج للتحقق من</b> '+esc(ver.join('، '))+'</div>');
    bits.push('<div class="tool-note">'+t.join('')+'</div>');
   }
   return '<div class="result-item"><strong>'+esc(row.label)+'</strong>'+(bits.length?'<div class="stack">'+bits.join('')+'</div>':'')+'</div>';
  }).join('');
  return '<div class="result-group"><h4>'+esc(c.title)+' '+tag(ar(g.subjects.length)+' بند',key==='price'||key==='review')+'</h4><p>'+esc(c.body)+'</p>'+subjects+'</div>';
 }).join('');
 const answers=model.hist.map((h,i)=>{
  let ans=!h.answer.length?'أجّلتم هذا الموضوع':h.labels.join('، ');
  let extra='';
  if(h.parked&&h.parked.length)extra+='<div class="hint">مؤجّل: '+esc(h.parked.map(id=>I[id]?.tx||id).join('، '))+'</div>';
  if(h.reused)extra+=' '+tag('أُعيد استخدام الإجابة');
  if(h.text)extra+='<div class="hint">وصف إضافي: '+esc(h.text)+'</div>';
  return '<li>'+(h.who?'<div class="hint">'+esc(h.who)+'</div>':'')+'<strong>'+ar(i+1)+'. '+esc(h.t)+'</strong><div class="answer">'+esc(ans)+'</div>'+extra+'</li>';
 }).join('');
 const safety=model.safety.map(k=>D.safeguards[k]).filter(Boolean).map(w=>'<div class="warn"><strong>تنبيه حماية:</strong> '+esc(w)+'</div>').join('');
 const extras=[];
 if(s.positive&&s.positive.length)extras.push('<div class="result-extra"><h4>ما يسير جيدًا كما وصفتم</h4><div class="row">'+s.positive.map(p=>tag(p,true)).join('')+'</div></div>');
 if(s.effects&&s.effects.length)extras.push('<div class="result-extra"><h4>الآثار التي ذكرتموها</h4><div class="row">'+s.effects.map(e=>tag(e)).join('')+'</div></div>');
 if(s.context&&s.context.length)extras.push('<div class="result-extra"><h4>ملاحظات من إجاباتكم</h4><ul>'+s.context.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ul></div>');
 const main=groups||'<div class="notice">لم نرَ من إجاباتكم ما يستدعي فحصًا أعمق حاليًا. هذه قراءة أولية، ولا تستبعد وجود أمور لم تُذكر.</div>';
 return '<article class="q-card">'+
  '<div class="q-top"><span class="eyebrow">التشخيص المجاني</span><span class="q-step">الخلاصة</span></div>'+
  '<h2 class="q-title" id="q-title" tabindex="-1">خلاصة إجاباتكم</h2>'+
  '<p class="result-lead">هذه قراءة أولية مبنية على اختياراتكم. يمكنكم مراجعة إجاباتكم أو طباعة الخلاصة قبل مغادرة الصفحة.</p>'+
  safety+
  (model.hiddenDescription?'<p class="hint">حجبنا الوصف المكتوب عن الخلاصة والطباعة لحماية الخصوصية.</p>':'')+
  '<section class="result-section"><h3>أبرز ما ظهر من إجاباتكم</h3>'+main+'</section>'+
  (extras.length?'<div class="result-extras">'+extras.join('')+'</div>':'')+
  '<details class="answers-review"><summary><span>مراجعة إجاباتكم</span><span class="hint">'+ar(model.hist.length)+' سؤالًا</span></summary><div class="answers-body"><ol class="answers-list">'+(answers||'<li>لا توجد إجابات.</li>')+'</ol></div></details>'+
  '<div class="summary-cta"><div><h3>هل ترغبون أن نراجع الخلاصة معكم؟</h3><p>يمكنكم العودة إلى الخدمات واختيار ما يناسبكم، أو التواصل مع فريق مُنجد لمناقشة النتيجة.</p></div><a class="btn" href="index.html#services">العودة إلى الخدمات</a></div>'+
  '<div class="actions no-print"><div class="actions-main"><button type="button" class="btn-outline" data-action="back">تعديل آخر إجابة</button></div><div class="actions-secondary"><button type="button" class="btn-outline" data-action="print">طباعة الخلاصة</button><button type="button" class="btn-link" data-action="restart">إعادة البدء</button></div></div>'+
 '</article>';
}

function render(){
 const app=document.getElementById('app');
 const model=currentModel();
 app.innerHTML=model.done?renderSummary(model):renderQuestion(model);
 if(state.focus){
  state.focus=false;
  requestAnimationFrame(()=>{
   const el=document.getElementById('q-title');
   if(el)el.focus({preventScroll:true});
   if(state.scroll){state.scroll=false;const card=app.querySelector('.q-card');if(card)card.scrollIntoView({block:'start'})}
  });
 }
}

function submitCurrent(mode){
 const model=currentModel();
 if(model.done)return;
 const q=model.next;
 try{
  let hist;
  if(mode==='defer'){
   if(!q.defer)throw Error('لا يمكن تأجيل هذا السؤال.');
   hist=Flow.submit(state.history,[],{defer:true});
   // Only Back can restore this unfinished answer. It is not an assessment response.
   hist.at(-1).draft=state.ui;
  }else if(mode==='reuse'){
   if(!q.previous||!Flow.valid(q,q.previous.answer))throw Error('لا يمكن استخدام الإجابة السابقة هنا.');
   hist=Flow.submit(state.history,q.previous.answer.slice(),{reuse:true});
  }else{
   const extra={};
   if(q.key==='menu'||q.key==='generalMenu'){
    const parked=state.ui.parked.filter(id=>state.ui.answer.includes(id));
    if(parked.length>=state.ui.answer.length)throw Error('أبقوا موضوعًا واحدًا على الأقل غير مؤجّل.');
    if(parked.length)extra.parked=parked.slice();
   }
   if(Flow.allowsText(q.key,state.ui.answer,model.safety))extra.text=state.ui.text;
   hist=Flow.submit(state.history,state.ui.answer.slice(),extra);
  }
  state.history=hist;resetUi();state.focus=true;state.scroll=true;render();
 }catch(err){
  state.error=err.message||'تعذّر الانتقال.';
  render();
 }
}

document.addEventListener('click',e=>{
 const t=e.target.closest('[data-action]');
 if(!t)return;
 const action=t.dataset.action;
 if(action==='toggle-cat'){
  e.preventDefault();const cat=t.dataset.cat;
  if(state.openCats.has(cat))state.openCats.delete(cat);else state.openCats.add(cat);
  render();
  requestAnimationFrame(()=>{const s=[...document.querySelectorAll('summary[data-cat]')].find(x=>x.dataset.cat===cat);if(s)s.focus()});
  return;
 }
 if(action==='toggle-opt'){
  const model=currentModel();if(model.done)return;
  const q=model.next,id=t.dataset.id;
  state.ui.answer=q.multi?Flow.toggle(q,state.ui.answer,id):[id];
  if(q.key==='menu'||q.key==='generalMenu')state.ui.parked=state.ui.parked.filter(x=>state.ui.answer.includes(x));
  state.error='';render();
  requestAnimationFrame(()=>{const b=[...document.querySelectorAll('[data-action="toggle-opt"]')].find(x=>x.dataset.id===id);if(b)b.focus({preventScroll:true})});
  return;
 }
 if(action==='toggle-park'){
  const id=t.dataset.id;if(!state.ui.answer.includes(id))return;
  state.ui.parked=state.ui.parked.includes(id)?state.ui.parked.filter(x=>x!==id):state.ui.parked.concat(id);
  render();
  requestAnimationFrame(()=>{const b=[...document.querySelectorAll('[data-action="toggle-park"]')].find(x=>x.dataset.id===id);if(b)b.focus({preventScroll:true})});
  return;
 }
 if(action==='submit'){submitCurrent('submit');return}
 if(action==='defer'){submitCurrent('defer');return}
 if(action==='reuse'){submitCurrent('reuse');return}
 if(action==='back'){
  if(state.history.length){
   const step=state.history.pop();
   const {answer,parked,text}=step.draft||step;
   state.ui={answer,parked,text};state.error='';
   for(const id of answer)if(I[id]?.cat)state.openCats.add(I[id].cat);
   state.focus=true;state.scroll=true;render();
  }
  return;
 }
 if(action==='restart'){state.history=[];resetUi();state.openCats=new Set();state.focus=true;state.scroll=true;render();return}
 if(action==='print'){window.print();return}
});

document.addEventListener('input',e=>{
 if(e.target&&e.target.id==='extra-text')state.ui.text=e.target.value;
});

render();
})();
