(function(){
'use strict';
const D=globalThis.ASSESSMENT_DATA;
const Flow=globalThis.MunjidFlow;
const I=D.inventory;
const CATS=Object.fromEntries(D.cats.map(([id,name])=>[id,name]));
const EXAMPLES=Object.fromEntries(D.cats.map(([id,,example])=>[id,example]));
const GROUP_CATS=D.generalAnchor.filter(c=>c!=='res');
const AR_DIGITS='٠١٢٣٤٥٦٧٨٩';
const ar=n=>String(n).replace(/[0-9]/g,d=>AR_DIGITS[+d]);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={history:[],ui:{answer:[],parked:[],text:''},query:'',openCats:new Set(),error:'',focus:true,scroll:false,editing:null};

function currentModel(){return Flow.read(state.history)}
function resetUi(){state.ui={answer:[],parked:[],text:''};state.query='';state.error=''}
function restoreStep(index){
 const step=state.history[index];
 if(!step)return;
 const {answer,parked,text}=step.draft||step;
 state.history=state.history.slice(0,index);
 state.ui={answer,parked,text};state.query='';state.error='';
 for(const id of answer)if(I[id]?.cat)state.openCats.add(I[id].cat);
 state.focus=true;state.scroll=true;render();
}
function sameResponse(a,b){
 const sameSet=(x,y)=>x.length===y.length&&x.every(v=>y.includes(v));
 return a.id===b.id&&a.defer===b.defer&&a.text===b.text&&sameSet(a.answer,b.answer)&&sameSet(a.parked,b.parked);
}
function tag(text,on){return '<span class="tag'+(on?' on':'')+'">'+esc(text)+'</span>'}

function optionHTML(q,id,label){
 const multi=q.multi,selected=state.ui.answer.includes(id);
 const solo=q.solo?.includes(id)?'<small>تُختار بمفردها</small>':(q.sets?.some(g=>g.includes(id))?'<small>اختيار واحد فقط من هذه المجموعة</small>':'');
 return '<button type="button" class="opt'+(multi?' multi':'')+(selected?' checked':'')+'" data-action="toggle-opt" data-id="'+esc(id)+'" aria-pressed="'+(selected?'true':'false')+'"><span>'+esc(label)+solo+'</span></button>';
}

function renderMenu(q){
 return '<div class="topic-search"><label for="topic-search">البحث في الموضوعات <span class="hint">(اختياري)</span></label>'+
  '<input id="topic-search" type="search" maxlength="70" autocomplete="off" spellcheck="false" aria-controls="topic-results" placeholder="مثلاً الموافقات أو التطوّع" value="'+esc(state.query)+'">'+
  '<span class="hint">اكتبوا كلمة دون أسماء أو تفاصيل خاصة. تبقى اختياراتكم عند تغيير البحث.</span></div>'+
  '<div id="topic-results">'+menuResults(q)+'<!-- end-topic-results --></div>';
}
function menuResults(q){
 if(state.query.trim()){
  const hits=Flow.findTopics(q,state.query);
  const matches=hits.length?hits.map(({id,label})=>optionHTML(q,id,label)).join(''):
    q.a.filter(([id])=>['uncertain','extra'].includes(id)).map(([id,label])=>optionHTML(q,id,label)).join('');
  return '<div class="between"><p class="hint" role="status">'+(hits.length?'الموضوعات المطابقة · '+ar(hits.length):'لم نجد موضوعًا بهذه الكلمات. جرّبوا كلمة أقصر أو اعرضوا كل الموضوعات.')+'</p>'+
    '<button type="button" class="btn-link" data-action="clear-search">عرض كل الموضوعات</button></div>'+
    '<div class="options two-col">'+matches+'</div>';
 }
 const res=[],misc=[],byCat={};
 for(const [id,label] of q.a){
  const cat=I[id]?.cat||'special';
  if(cat==='res')res.push([id,label]);
  else if(['uncertain','nothing','unsureGeneral'].includes(id))continue;
  else if(cat==='misc'||!CATS[cat]||!GROUP_CATS.includes(cat))misc.push([id,label]);
  else (byCat[cat]=byCat[cat]||[]).push([id,label]);
 }
 const quickIds=['uncertain','nothing','unsureGeneral'];
 const quick=q.a.filter(([id])=>quickIds.includes(id));
 let out='';
 if(quick.length){
  out+='<section class="menu-section"><div class="section-title"><h3>خيارات سريعة</h3><span class="hint">إذا لم تحدّدوا موضوعًا بعد</span></div><div class="options two-col">'+quick.map(([id,l])=>optionHTML(q,id,l)).join('')+'</div></section>';
 }
 if(res.length){
  const sel=res.filter(([id])=>state.ui.answer.includes(id)).length;
  out+='<section class="menu-section"><div class="section-title"><h3>'+esc(CATS.res||'نتائج العمل')+'</h3><span class="hint">اختياراتكم · '+ar(sel)+' من '+ar(res.length)+'</span></div><div class="options two-col">'+res.map(([id,l])=>optionHTML(q,id,l)).join('')+'</div></section>';
 }
 out+='<section class="menu-section"><div class="section-title"><h3>بقية الموضوعات</h3><span class="hint">افتحوا أي مجال لعرض خياراته.</span></div><div class="menu-groups">';
 for(const cat of GROUP_CATS){
  const items=byCat[cat]||[];
  if(!items.length)continue;
  const sel=items.filter(([id])=>state.ui.answer.includes(id)).length;
  const open=state.openCats.has(cat)?' open':'';
  const full=items.length===D.qs.menu.a.filter(([id])=>I[id]?.cat===cat).length;
  const preview=full?EXAMPLES[cat]:'الخيارات المتبقية '+ar(items.length);
  out+='<details class="menu-group" data-cat="'+cat+'"'+open+'><summary data-action="toggle-cat" data-cat="'+cat+'"><span>'+esc(CATS[cat]||cat)+'<small>'+esc(preview)+'</small></span>'+(sel?tag('اخترتم '+ar(sel),true):'')+'</summary><div class="menu-body"><div class="options">'+items.map(([id,l])=>optionHTML(q,id,l)).join('')+'</div></div></details>';
 }
 out+='</div></section>';
 if(misc.length){
  const sel=misc.filter(([id])=>state.ui.answer.includes(id)).length;
  out+='<section class="menu-section"><div class="section-title"><h3>خيارات أخرى</h3><span class="hint">'+ar(sel)+' من '+ar(misc.length)+'</span></div><div class="options two-col">'+misc.map(([id,l])=>optionHTML(q,id,l)).join('')+'</div></section>';
 }
 return out;
}

function renderQuestion(model){
 const q=model.next;
 if(!q)return '<div class="q-card"><div class="warn">تعذّر عرض السؤال التالي. أعد تحميل الصفحة للمحاولة من جديد.</div></div>';
 const isGrouped=q.menu;
 let selected=state.ui.answer.filter(v=>q.a.some(o=>o[0]===v));
 if(selected.length!==state.ui.answer.length)state.ui.answer=selected;
 if(q.parkable)state.ui.parked=state.ui.parked.filter(id=>selected.includes(id));
 else state.ui.parked=[];
 const allParked=q.parkable&&selected.length>0&&state.ui.parked.length>=selected.length;
 const valid=Flow.valid(q,selected)&&!allParked;
 const reuseOk=!!(q.previous&&Flow.valid(q,q.previous.answer));
 const parkedDescription=q.key==='unclear'&&state.ui.parked.includes('other');
 const showText=!parkedDescription&&Flow.allowsText(q.key,selected,model.safety);
 const blockedText=!parkedDescription&&!showText&&(Flow.detailGuard(q.key,selected)||Flow.allowsText(q.key,selected,[]));
 const hints=[];
 const last=model.hist.at(-1);
 const firstNotice=last?.menu||last?.key==='infoQ'||last?.key==='set_trust';
 const safeguards=firstNotice?model.safety.map(k=>D.safeguards[k]).filter(note=>note&&note!==q.note):[];
 if(q.multi&&q.key!=='skillsQ')hints.push('اختاروا كل ما ينطبق.');
 if(q.hint)hints.push(q.hint);
 if(q.key==='effects'&&q.sets?.length)hints.push('إذا زاد الجهد والتكلفة، اختاروا «زاد الجهد والتكلفة معًا».');
 const section=q.section==='البداية'?'التشخيص المجاني':(q.section||'التشخيص المجاني');
 const opts=isGrouped?renderMenu(q):'<div class="options'+(q.a.length>4?' two-col':'')+'">'+q.a.map(([id,label])=>optionHTML(q,id,label)).join('')+'</div>';
 const pin=q.parkable&&selected.length>0;
 const submit='<button type="button" class="btn" data-action="submit"'+(valid?'':' disabled')+'>متابعة</button>';
 let parkBox='';
 if(pin){
  const canPark=selected.length>1||allParked;
  parkBox='<div class="park-box"><strong>اختياراتكم</strong>'+
  (canPark?'<p class="hint">يمكنكم تأجيل موضوع ليظهر في الخلاصة دون تقييم، أو إزالته تمامًا. أبقوا موضوعًا واحدًا على الأقل للمتابعة.</p>':'')+
  '<div class="park-chips">'+selected.map(id=>{
   const on=state.ui.parked.includes(id);
   const label=esc(q.a.find(([key])=>key===id)[1]);
   const park=canPark?'<button type="button" class="park-chip'+(on?' parked':'')+'" data-action="toggle-park" data-id="'+esc(id)+'" aria-label="'+(on?'إلغاء تأجيل ':'تأجيل ')+label+'" aria-pressed="'+on+'">'+(on?'إلغاء التأجيل':'تأجيل')+'</button>':'';
   return '<div class="selected-topic"><span>'+label+'</span>'+park+
    '<button type="button" class="btn-link" data-action="remove-topic" data-id="'+esc(id)+'" aria-label="إزالة '+label+'">إزالة</button></div>';
  }).join('')+'</div></div>';
 }
 const prevBox=q.previous?'<div class="reuse-box"><span>إجابتكم السابقة عن «'+esc(q.previous.label)+'»: '+esc(q.previous.answer.map(v=>(q.a.find(o=>o[0]===v)||[v,v])[1]).join('، '))+'</span><span><button type="button" class="btn-outline" data-action="reuse"'+(reuseOk?'':' disabled')+'>تنطبق الإجابة نفسها هنا</button></span></div>':'';
 const textLabel=q.key==='effects'?'صفوا الأثر الآخر (اختياري)':q.key==='unclear'?'صفوا الموقف الآخر (اختياري)':q.key==='otherKind'?'صفوا ما تلاحظونه باختصار (اختياري)':'وضّحوا باختصار ما تقصدونه (اختياري)';
 const textBox=showText?'<div class="extra-text"><label for="extra-text">'+textLabel+'</label><span class="hint" id="text-hint">تجنّبوا الأسماء والمعلومات الحساسة. سيظهر الوصف في الخلاصة.</span><textarea id="extra-text" aria-describedby="text-hint" maxlength="140" rows="2" placeholder="١٤٠ حرفًا كحدّ أقصى">'+esc(state.ui.text)+'</textarea></div>':'';
 const errBox=state.error?'<div class="warn" id="form-error" role="alert" tabindex="-1">'+esc(state.error)+'</div>':'';
 const editHint=state.editing&&state.history.length===state.editing.index&&state.editing.original.length>state.history.length+1?
  '<div class="notice">إذا غيّرتم هذه الإجابة، سنعيد طرح الأسئلة التالية بحسب اختياركم الجديد.</div>':'';
 const back=state.history.length?'<button type="button" class="btn-outline" data-action="back">رجوع خطوة</button>':'';
 const secondary=state.editing?back+'<button type="button" class="btn-link" data-action="cancel-edit">إلغاء التعديل والعودة إلى الخلاصة</button>':
  back+(state.history.length?'<button type="button" class="btn-link" data-action="restart">إعادة البدء</button>':'');
 const undoBox=state.ui.undo?'<div class="notice between"><span role="status">أُلغي اختيار سابق لتعارضه مع الإجابة الجديدة.</span><button class="btn-outline" type="button" data-action="undo-choice">استعادة الاختيارات السابقة</button></div>':'';
 return '<article class="q-card">'+
  '<div class="q-top"><span class="eyebrow">'+esc(section)+'</span><span class="q-step">سؤال '+ar(model.hist.length+1)+'</span></div>'+
  (q.who?'<p class="q-lead" id="q-subject">'+esc(q.who)+'</p>':'')+
  '<h2 class="q-title" id="q-title" tabindex="-1"'+(q.who?' aria-describedby="q-subject"':'')+'>'+esc(q.t)+'</h2>'+
  editHint+
  safeguards.map(note=>'<div class="warn">'+esc(note)+'</div>').join('')+
  (q.note?'<div class="notice">'+esc(q.note)+'</div>':'')+
  (hints.length?'<p class="hint">'+esc(hints.join(' '))+'</p>':'')+
  prevBox+opts+undoBox+parkBox+textBox+
  (blockedText?'<p class="hint" role="status">لحماية الخصوصية، نكتفي بالاختيارات ونحجب الأوصاف المكتوبة عن الخلاصة والطباعة.</p>':'')+errBox+
  (allParked?'<div class="warn" role="status">للمتابعة، ألغوا تأجيل أحد الموضوعات أو اختاروا موضوعًا آخر.</div>':'')+
  (pin?'<div class="choice-bar">'+submit+
    (parkBox?'<button type="button" class="btn-link" data-action="review-selection">مراجعة الاختيارات</button>':'')+
    '<span class="hint" role="status">للمراجعة الآن '+ar(selected.length-state.ui.parked.length)+'</span></div>':'')+
  '<div class="actions">'+
   '<div class="actions-main">'+(pin?'':submit)+
   (q.defer?'<button type="button" class="btn-outline" data-action="defer">تأجيل هذا الموضوع</button>':'')+'</div>'+
   '<div class="actions-secondary">'+secondary+'</div>'+
  '</div>'+
 '</article>';
}

// The public page has no team decision, booking or pricing step.
const outcomes={
 review:{title:'موضوعات تستحق المراجعة',step:'اختاروا سؤالًا واحدًا وناقشوه مع مَن يشارككم العمل. إذا احتجتم مساعدة، يمكن لفريق مُنجد مراجعة مدى ملاءمة الخدمة معكم.'},
 ask:{title:'ما يحتاج إلى توضيح',step:'إذا لم يتّضح المطلوب بعد، قد يفيدكم لقاء استيضاح مجاني قصير مع فريق مُنجد.'},
 out:{title:'خارج نطاق التشخيص',step:'يمكنكم الاستعانة بجهة متخصّصة في هذا الجانب عند الحاجة.'},
 later:{title:'مؤجّل باختياركم',step:'لم نقيّم المؤجّل. للعودة إليه، افتحوا «مراجعة الإجابات وتعديلها» وعدّلوا الاختيار الذي أجّلتموه.'},
 none:{title:'لا تظهر حاجة الآن',step:'لا تشير هذه الواقعة وحدها إلى حاجة لتشخيص أعمق.'}
};

function renderSubject(row){
 const facts=row.facts.map(f=>'<span>'+esc(f)+'</span>').join('');
 const check=row.check?'<p class="check-question"><b>سؤال للتحقّق</b> '+esc(row.check)+'</p>':'';
 const boundary=row.external.length?'<div class="boundary">'+(row.partial?'<b>خارج نطاق التشخيص</b> ':'')+esc(row.external.join(' '))+'</div>':'';
 return '<div class="result-item"><strong>'+esc(row.label)+'</strong>'+
  (facts?'<div class="facts">'+facts+'</div>':'')+boundary+check+'</div>';
}

function renderSummary(model){
 const s=Flow.summary(model);
 const groups=Object.keys(outcomes).filter(key=>s.group.some(g=>g.key===key));
 const topics=groups.map(key=>{
  const group=s.group.find(g=>g.key===key);
  return '<section class="result-group"><h3>'+esc(outcomes[key].title)+'</h3>'+
   group.subjects.map(renderSubject).join('')+'</section>';
 }).join('');
 const nextSteps=groups.filter(key=>key!=='out'||groups.length===1).map(key=>'<p>'+esc(outcomes[key].step)+'</p>').join('');
 const answers=model.hist.map((h,i)=>{
  let ans=!h.answer.length?'أجّلتم هذا الموضوع':h.labels.join('، ');
  let extra='';
  if(h.parked&&h.parked.length)extra+='<div class="hint">مؤجّل: '+esc(h.parked.map(id=>h.labels[h.answer.indexOf(id)]).join('، '))+'</div>';
  if(h.reused)extra+=' '+tag('أُعيد استخدام الإجابة');
  if(h.text)extra+='<div class="hint">وصف إضافي: '+esc(h.text)+'</div>';
  return '<li>'+(h.who?'<div class="hint">'+esc(h.who)+'</div>':'')+'<strong>'+ar(i+1)+'. '+esc(h.t)+'</strong><div class="answer">'+esc(ans)+'</div>'+extra+
    '<button type="button" class="btn-link" data-action="edit-answer" data-id="'+i+'" aria-label="تعديل إجابة السؤال '+ar(i+1)+'">تعديل الإجابة</button></li>';
 }).join('');
 const safety=model.safety.map(k=>D.safeguards[k]).filter(Boolean).map(w=>'<div class="warn"><strong>تنبيه حماية:</strong> '+esc(w)+'</div>').join('');
 const extras=[];
 if(s.positive&&s.positive.length)extras.push('<div class="result-extra"><h3>ما يسير جيدًا كما وصفتم</h3><div class="row">'+s.positive.map(p=>tag(p,true)).join('')+'</div></div>');
 if(s.effects&&s.effects.length)extras.push('<div class="result-extra"><h3>الأثر العام على العمل أو المستفيدين</h3><div class="row">'+s.effects.map(e=>tag(e)).join('')+'</div></div>');
 if(s.context&&s.context.length)extras.push('<div class="result-extra"><h3>ملاحظات من إجاباتكم</h3><ul>'+s.context.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ul></div>');
 const main=topics||'<div class="notice">'+esc(s.intro)+'</div>';
 return '<article class="q-card">'+
  '<div class="q-top"><span class="eyebrow">التشخيص المجاني</span><span class="q-step">الخلاصة</span></div>'+
  '<h2 class="q-title" id="q-title" tabindex="-1">خلاصة إجاباتكم</h2>'+
  '<p class="result-lead">هذه قراءة أولية لما ذكرتموه. لا تحدّد سبب المشكلة ولا تُرسل إجاباتكم إلى الفريق.</p>'+
  safety+
  (model.hiddenDescription?'<p class="hint">حجبنا الوصف المكتوب عن الخلاصة والطباعة لحماية الخصوصية.</p>':'')+
  '<div class="result-section">'+main+'</div>'+
  (extras.length?'<div class="result-extras">'+extras.join('')+'</div>':'')+
  (nextSteps?'<section class="next-step"><h3>الخطوة التالية</h3>'+nextSteps+'</section>':'')+
  '<details class="answers-review"><summary><span>مراجعة الإجابات وتعديلها</span><span class="hint">عدد الخطوات '+ar(model.hist.length)+'</span></summary><div class="answers-body"><ol class="answers-list">'+(answers||'<li>لا توجد إجابات.</li>')+'</ol></div></details>'+
  '<div class="summary-cta no-print"><p>لن تُحفظ الإجابات بعد إغلاق الصفحة أو إعادة تحميلها. للاحتفاظ بالخلاصة، اختاروا «طباعة الخلاصة» ثم احفظوها كملف إن أتاح جهازكم ذلك. راجعوا محتواها قبل مشاركتها.</p><a class="btn" href="index.html#services">العودة إلى صفحة الخدمات</a></div>'+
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
   const el=document.getElementById('form-error')||document.getElementById('q-title');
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
   if(q.parkable){
    const parked=state.ui.parked.filter(id=>state.ui.answer.includes(id));
    if(parked.length>=state.ui.answer.length)throw Error('أبقوا موضوعًا واحدًا على الأقل غير مؤجّل.');
    if(parked.length)extra.parked=parked.slice();
   }
   if(Flow.allowsText(q.key,state.ui.answer,model.safety))extra.text=state.ui.text;
   hist=Flow.submit(state.history,state.ui.answer.slice(),extra);
  }
  if(state.editing){
   const {original,index}=state.editing;
   if(hist.length===index+1&&hist.every((step,i)=>sameResponse(step,original[i])))hist=original;
   if(hist===original||Flow.read(hist).done)state.editing=null;
  }
  state.history=hist;resetUi();state.focus=true;state.scroll=true;render();
 }catch(err){
  state.error=err.message||'تعذّر الانتقال.';
  state.focus=true;state.scroll=true;render();
 }
}

document.addEventListener('click',e=>{
 const t=e.target.closest('[data-action]');
 if(!t)return;
 const action=t.dataset.action;
 if(action==='clear-search'){
  state.query='';render();
  document.getElementById('topic-search')?.focus();
  return;
 }
 if(action==='remove-topic'){
  const id=t.dataset.id;
  if(!state.ui.answer.includes(id))return;
  state.ui.answer=state.ui.answer.filter(v=>v!==id);
  state.ui.parked=state.ui.parked.filter(v=>v!==id);
  state.ui.undo=null;state.error='';render();
  requestAnimationFrame(()=>{
    const el=document.querySelector('.selected-topic button')||document.getElementById('topic-search')||document.getElementById('q-title');
    el?.focus();
  });
  return;
 }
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
  const {answer,parked,text}=state.ui;
  const updated=Flow.toggle(q,answer,id);
  state.ui.undo=q.multi&&answer.some(v=>v!==id&&!updated.includes(v))?{answer,parked,text}:null;
  state.ui.answer=updated;
  if(q.parkable)state.ui.parked=state.ui.parked.filter(x=>state.ui.answer.includes(x));
  state.error='';render();
  requestAnimationFrame(()=>{const b=[...document.querySelectorAll('[data-action="toggle-opt"]')].find(x=>x.dataset.id===id);if(b)b.focus({preventScroll:true})});
  return;
 }
 if(action==='undo-choice'&&state.ui.undo){
  state.ui=state.ui.undo;
  state.focus=true;state.scroll=true;render();return;
 }
 if(action==='review-selection'){
  const selected=document.querySelector('.park-box');
  selected?.querySelector('button')?.focus({preventScroll:true});
  selected?.scrollIntoView({block:'start'});return;
 }
 if(action==='toggle-park'){
  state.ui.undo=null;
  const id=t.dataset.id;if(!state.ui.answer.includes(id))return;
  state.ui.parked=state.ui.parked.includes(id)?state.ui.parked.filter(x=>x!==id):state.ui.parked.concat(id);
  render();
  requestAnimationFrame(()=>{const b=[...document.querySelectorAll('[data-action="toggle-park"]')].find(x=>x.dataset.id===id);if(b)b.focus({preventScroll:true})});
  return;
 }
 if(action==='submit'){submitCurrent('submit');return}
 if(action==='defer'){submitCurrent('defer');return}
 if(action==='reuse'){submitCurrent('reuse');return}
 if(action==='edit-answer'){
  const index=Number(t.dataset.id);
  if(!state.history[index]||!currentModel().done)return;
  state.editing={original:state.history,index};
  restoreStep(index);return;
 }
 if(action==='cancel-edit'&&state.editing){
  state.history=state.editing.original;state.editing=null;
  resetUi();state.focus=true;state.scroll=true;render();
  return;
 }
 if(action==='back'){restoreStep(state.history.length-1);return}
 if(action==='restart'){state.history=[];state.editing=null;resetUi();state.openCats=new Set();state.focus=true;state.scroll=true;render();return}
 if(action==='print'){window.print();return}
});

document.addEventListener('input',e=>{
 if(e.target?.id==='topic-search'){
  const q=currentModel().next;
  if(!q?.menu)return;
  state.query=e.target.value.slice(0,70);
  // Keep the original input in place so mobile keyboards and composition survive filtering.
  document.getElementById('topic-results').innerHTML=menuResults(q);
 }
 if(e.target&&e.target.id==='extra-text')state.ui.text=e.target.value;
});

render();
})();
