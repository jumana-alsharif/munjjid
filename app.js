{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=()=>Math.random().toString(36).slice(2,10);

const ICONS={
 needs:['بحث','<circle cx="14" cy="14" r="8"/><path d="m20 20 7 7"/><path d="M11 14h6M14 11v6"/>'],
 skills:['نجمة','<path d="M16 4l3.5 7 7.5 1-5.5 5.3 1.3 7.7L16 21.4 9.2 25l1.3-7.7L5 12l7.5-1z"/>'],
 roles:['بطاقة','<rect x="4" y="6" width="24" height="20" rx="3"/><circle cx="12" cy="14" r="3"/><path d="M8 21c1-2.5 7-2.5 8 0M19 13h5M19 18h5"/>'],
 hire:['توظيف','<circle cx="12" cy="11" r="5"/><path d="M3 27c1-5 5-7 9-7s8 2 9 7"/><path d="M24 10v8M20 14h8"/>'],
 hr:['مبنى','<path d="M5 27V13l11-8 11 8v14z"/><path d="M12 27v-8h8v8"/>'],
 diag:['نبض','<path d="M4 16h5l3-7 5 14 3-7h8"/>'],
 buoy:['طوق','<circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="5"/><path d="M8 8l4 4M24 8l-4 4M8 24l4-4M24 24l-4-4"/>']
};
const AUD={startup:'الشركات الناشئة',sme:'الصغيرة والمتوسطة'};
const STATUSES=['جديد','تم التواصل','تم تحديد الاجتماع','مغلق'];
const FREE_DIAGNOSIS_ID='free-diagnosis';
const FREE_DIAGNOSIS={
 id:FREE_DIAGNOSIS_ID,icon:'diag',n:'التشخيص المجاني',
 d:'أجيبوا عن أسئلة حول عملكم واحصلوا فورًا على خلاصة توضّح الجوانب التي تستحق المراجعة.',
 a:['startup','sme'],price:'مجاني',priceNote:'يبدأ فورًا',visible:true
};

// Default content: used until the owner saves their own version.
const DEF={
 heroTitle:$('hTitle').textContent,heroLead:$('hLead').textContent,
 about1:$('ab1').textContent,about2:$('ab2').textContent,
 vision:$('vis').textContent,mission:$('mis').textContent,
 problems:[...$('probs').querySelectorAll('li')].map(l=>l.textContent.trim()),
 contact:{phone:'',whatsapp:'',email:''},
 services:[
  FREE_DIAGNOSIS,
  {id:'needs',icon:'needs',n:'تحديد احتياجات الكفاءات',d:'نحدد احتياجات شركتك من الكفاءات بناءً على أهدافها ومرحلتها الحالية، قبل أن تبدأ أي عملية توظيف.',a:['startup'],price:'',visible:true},
  {id:'skills',icon:'skills',n:'تحديد المهارات والكفاءات لكل دور',d:'نرسم المهارات والكفاءات المطلوبة في كل دور، لتعرف بدقة من تبحث عنه وكيف تقيّمه.',a:['startup'],price:'',visible:true},
  {id:'roles',icon:'roles',n:'تحديد الأدوار والمسؤوليات والصلاحيات',d:'نصمم الأدوار ونوضح المسؤوليات والصلاحيات والمتطلبات، فينتهي تداخل الأدوار وتتضح المهام.',a:['startup'],price:'',visible:true},
  {id:'hire',icon:'hire',n:'استقطاب الكفاءات',d:'منهجية مرنة للاستقطاب تساعدك على الوصول إلى الكفاءات المناسبة لاحتياجات شركتك واختيارها.',a:['startup','sme'],price:'',visible:true},
  {id:'hr',icon:'hr',n:'بناء أساس إدارة الموارد البشرية',d:'نضع معك الأساس الذي تقوم عليه إدارة الموارد البشرية في شركتك ليدعم نموها.',a:['startup'],price:'',visible:true},
  {id:'diag',icon:'diag',n:'التشخيص والتطوير التنظيمي',d:'عند وجود موظفين ومشكلات تنظيمية قائمة، نشخّص المشكلة وجذورها، ونحدد الفجوات، ونختار الحل المناسب وننفذه ونقيس أثره.',a:['sme'],price:'',visible:true}
 ]
};
let C=clone(DEF);
const normalizeServices=list=>{
 const arr=(Array.isArray(list)?list:[]).filter(s=>s&&typeof s==='object');
 const saved=arr.find(s=>s.id===FREE_DIAGNOSIS_ID);
 return [{...clone(FREE_DIAGNOSIS),...saved,visible:true},...arr.filter(s=>s.id!==FREE_DIAGNOSIS_ID)];
};
const svcs=()=>C.services.filter(s=>s.visible!==false);
const isAssessment=s=>s?.id===FREE_DIAGNOSIS_ID;
const formServices=()=>svcs().filter(s=>!isAssessment(s));

/* ---------- public page ---------- */
const list=$('svcList');let filter='all';
const icon=k=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(ICONS[k]||ICONS.buoy)[1]}</svg>`;
const renderServices=()=>{
 const items=svcs().filter(s=>filter==='all'||(s.a||[]).includes(filter));
 list.innerHTML=items.length?items.map(s=>`
 <li class="svc" data-id="${esc(s.id)}" ${isAssessment(s)?'':`tabindex="0" role="button" aria-label="اطلب خدمة ${esc(s.n)}"`}>
  <span class="ic">${icon(s.icon)}</span>
  <div><h3>${esc(s.n)}</h3><p>${esc(s.d)}</p><div class="tags">${(s.a||[]).map(x=>`<span class="tag">${esc(AUD[x]||x)}</span>`).join('')}</div></div>
  <div class="side"><span class="price">${s.price?esc(s.price):'حسب احتياج الشركة'}<small>${s.price?esc(s.priceNote||''):'يُحدَّد بعد الاجتماع الأول'}</small></span>${isAssessment(s)?'<a class="btn" href="free-diagnosis.html" aria-label="اطلب خدمة التشخيص المجاني">اطلب الخدمة</a>':'<span class="btn">اطلب الخدمة</span>'}</div>
 </li>`).join(''):'<li class="empty">لا توجد خدمات في هذه الفئة حاليًا.</li>';
};
const render=()=>{
 $('hTitle').textContent=C.heroTitle;$('hLead').textContent=C.heroLead;
 $('ab1').textContent=C.about1;$('ab2').textContent=C.about2;
 $('vis').textContent=C.vision;$('mis').textContent=C.mission;
 $('probs').innerHTML=(C.problems||[]).filter(Boolean).map(p=>`<li><i></i>${esc(p)}</li>`).join('');
 renderServices();
 const sel=$('fSvc');if(sel){const cur=sel.value,fs=formServices();sel.innerHTML=fs.map(s=>`<option value="${esc(s.id)}">${esc(s.n)}</option>`).join('');if(fs.some(s=>s.id===cur))sel.value=cur}
 const c=C.contact||{};const bits=[];
 if(c.whatsapp)bits.push(`<a href="https://wa.me/${esc(c.whatsapp.replace(/\D/g,''))}">واتساب ${esc(c.whatsapp)}</a>`);
 if(c.phone)bits.push(`<span dir="ltr">${esc(c.phone)}</span>`);
 if(c.email)bits.push(`<span dir="ltr">${esc(c.email)}</span>`);
 $('contact').innerHTML=bits.join(' · ');
};
document.querySelectorAll('.chip').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.f;document.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c===b));renderServices()}));

/* ---------- request form ---------- */
const DAYS=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','السبت'];
const WINS=['من 9 إلى 11 صباحًا','من 11 إلى 1 ظهرًا','من 1 إلى 3 عصرًا','من 3 إلى 5 عصرًا','من 7 إلى 9 مساءً'];
const dBody=$('dBody'),formHTML=dBody.innerHTML;
const today=(()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`})();
const setupForm=()=>{
 if(DB&&ME)$('send').textContent='أرسل الطلب';
 $('days').innerHTML=DAYS.map((d,i)=>`<input type="checkbox" id="d${i}" value="${d}"><label for="d${i}">${d}</label>`).join('');
 $('wins').innerHTML=WINS.map((d,i)=>`<input type="checkbox" id="w${i}" value="${d}"><label for="w${i}">${d}</label>`).join('');
 const slots=$('slots');
 $('addSlot').addEventListener('click',()=>{if(slots.children.length>=3)return;const r=document.createElement('div');r.className='slot';r.innerHTML=`<input type="date" min="${today}" aria-label="التاريخ"><select aria-label="الفترة">${WINS.map(w=>`<option>${w}</option>`).join('')}</select><button type="button" aria-label="حذف الموعد">×</button>`;r.querySelector('button').onclick=()=>r.remove();slots.append(r);r.querySelector('input').focus()});
 $('fSvc').addEventListener('change',sync);
 $('form').addEventListener('submit',submit);
};
const sync=()=>{const s=C.services.find(x=>x.id===$('fSvc').value);$('dTitle').textContent=s?s.n:'طلب خدمة'};
const body=document.body;let last=null;
const open=id=>{
 const fs=formServices();
 if(!fs.some(s=>s.id===id))return;
 if(!$('form')){dBody.innerHTML=formHTML;setupForm()}
 const sel=$('fSvc');sel.innerHTML=fs.map(s=>`<option value="${esc(s.id)}">${esc(s.n)}</option>`).join('');
 last=document.activeElement;sel.value=id;sync();body.classList.add('open');setTimeout(()=>$('fName')?.focus(),300)};
const close=()=>{body.classList.remove('open');last?.focus?.()};
list.addEventListener('click',e=>{const li=e.target.closest('.svc');if(li&&!isAssessment(li.dataset))open(li.dataset.id)});
list.addEventListener('keydown',e=>{const li=e.target.closest('.svc');if(li&&!isAssessment(li.dataset)&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open(li.dataset.id)}});
$('close').onclick=close;$('scrim').onclick=close;
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('adm').hidden)closeAdm();else if(body.classList.contains('open'))close()});

/* ---------- platform ---------- */
let DB=null,U=null,ME=null,isAdmin=false;
const withTimeout=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);
const boot=async()=>{
 if(!(window.claude&&window.claude.use))return;
 DB=await withTimeout(Promise.resolve(window.claude.use('db')).catch(()=>null),10000);
 U=await withTimeout(Promise.resolve(window.claude.use('user')).catch(()=>null),10000);
 try{ME=U?await U.id():null}catch(_){ME=null}
 try{isAdmin=U?!!(await U.canEdit()):false}catch(_){isAdmin=false}
 if(DB){
  DB.doc('site/content').onSnapshot(snap=>{
   if(snap.exists){const d=snap.data();C={...clone(DEF),...clone(d),contact:{...DEF.contact,...(d.contact||{})}};C.services=normalizeServices(C.services);render();if(!$('adm').hidden&&!dirty)drawTab()}
  },()=>{});
 }
 if(DB&&ME&&$('send'))$('send').textContent='أرسل الطلب';
 if(isAdmin&&DB){$('admBtn').hidden=false;watchRequests()}
};

const submit=async e=>{
 e.preventDefault();const err=$('err');const v=id=>$(id).value.trim();
 const days=[...document.querySelectorAll('#days input:checked')].map(i=>i.value);
 const wins=[...document.querySelectorAll('#wins input:checked')].map(i=>i.value);
 const dates=[...$('slots').children].map(r=>({date:r.querySelector('input').value,win:r.querySelector('select').value})).filter(x=>x.date);
 if(!v('fName')||!v('fPhone')||!v('fEmail')||!v('fCo')){err.textContent='أكمل الحقول المطلوبة: الاسم والجوال والبريد واسم الشركة.';return}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('fEmail'))){err.textContent='البريد الإلكتروني غير صحيح، تأكد من كتابته كاملًا.';return}
 if(!dates.length&&(!days.length||!wins.length)){err.textContent='اختر يومًا وفترة واحدة على الأقل، أو أضف موعدًا محددًا للاجتماع الأول.';return}
 err.textContent='';const btn=$('send');btn.disabled=true;btn.textContent=DB&&ME?'جارٍ الإرسال…':'جارٍ تجهيز الملخص…';
 const svc=C.services.find(s=>s.id===v('fSvc'))||{n:''};
 const rec={id:uid(),service:svc.n,name:v('fName'),role:v('fRole'),phone:v('fPhone'),email:v('fEmail'),company:v('fCo'),size:v('fSize'),type:document.querySelector('[name=type]:checked').value,need:v('fNeed'),days,windows:wins,dates,mode:document.querySelector('[name=mode]:checked').value,status:'جديد',createdAt:new Date().toISOString()};
 let saved=false;
 try{if(DB&&ME){const ref=DB.doc('requests/'+ME);const s=await ref.get();const items=s.exists?[...(s.data().items||[])]:[];items.push(rec);await ref.set({items,updatedAt:rec.createdAt});saved=true}}catch(_){saved=false}
 const sum=`طلب خدمة من موقع منجد\nالخدمة: ${rec.service}\nالاسم: ${rec.name}${rec.role?' ('+rec.role+')':''}\nالشركة: ${rec.company}، ${rec.type}${rec.size?'، '+rec.size+' موظف':''}\nالجوال: ${rec.phone}\nالبريد: ${rec.email}\nالأيام: ${days.join('، ')||'—'}\nالفترات: ${wins.join('، ')||'—'}\nمواعيد محددة: ${dates.map(d=>d.date+' '+d.win).join('، ')||'—'}\nطريقة الاجتماع: ${rec.mode}${rec.need?'\nالاحتياج: '+rec.need:''}`;
 const wa=(C.contact||{}).whatsapp?.replace(/\D/g,'');
 dBody.scrollTop=0;
 dBody.innerHTML=`<div class="done"><img src="buoy.png" alt=""><h3>${saved?'وصلنا طلبك':'طلبك جاهز للإرسال'}</h3><p style="color:var(--muted)">${saved?'سنتواصل معك لتأكيد موعد الاجتماع الأول من الأوقات التي اخترتها.':'أرسل ملخص طلبك لفريق منجد'+(wa?' عبر واتساب':'، انسخه وأرسله لنا')+'.'}</p><pre id="sum"></pre><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">${!saved&&wa?`<a class="btn" href="https://wa.me/${wa}?text=${encodeURIComponent(sum)}">أرسل عبر واتساب</a>`:''}<button class="btn" id="copy">نسخ الملخص</button><button class="btn ghost" style="color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line)" id="again">طلب خدمة أخرى</button></div></div>`;
 $('sum').textContent=sum;
 $('copy').onclick=async ev=>{try{await navigator.clipboard.writeText(sum);ev.target.textContent='تم النسخ'}catch(_){ev.target.textContent='تعذّر النسخ، حدد النص وانسخه'}};
 $('again').onclick=()=>{dBody.innerHTML=formHTML;setupForm();open(formServices()[0]?.id)};
};

/* ---------- admin ---------- */
let tab='req',draft=null,dirty=false,REQ=[],stFilter='الكل';
const adm=$('adm'),admBody=$('admBody');
const openAdm=()=>{draft=clone(C);dirty=false;adm.hidden=false;body.style.overflow='hidden';drawTab()};
const closeAdm=()=>{if(dirty&&!adm.dataset.warned){adm.dataset.warned='1';$('admMsg').textContent='لديك تغييرات غير محفوظة. اضغط × مرة أخرى للخروج بدون حفظ.';return}delete adm.dataset.warned;adm.hidden=true;body.style.overflow='';dirty=false;$('admBtn').focus()};
$('admBtn').onclick=openAdm;$('admClose').onclick=closeAdm;
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-selected',x===b));drawTab()});
const markDirty=()=>{dirty=true;delete adm.dataset.warned;$('admMsg').textContent='تغييرات غير محفوظة'};
$('admSave').onclick=async()=>{
 const b=$('admSave');b.disabled=true;$('admMsg').textContent='جارٍ الحفظ…';
 draft.services=normalizeServices(draft.services.filter(s=>s.n.trim()));
 try{await DB.doc('site/content').set({...draft,updatedAt:new Date().toISOString()});C=clone(draft);dirty=false;render();$('admMsg').textContent='تم الحفظ، والتغييرات ظاهرة الآن في الموقع.'}
 catch(e){$('admMsg').textContent=e&&e.code==='invalid_argument'?'ليست لديك صلاحية التعديل على هذا الموقع.':'تعذّر الحفظ. تحقق من الاتصال وحاول مرة أخرى.'}
 b.disabled=false;
};
const fld=(label,path,val,area,ltr)=>`<label class="f"><span>${label}</span>${area?`<textarea data-p="${path}">${esc(val)}</textarea>`:`<input type="text" data-p="${path}" value="${esc(val)}"${ltr?' dir="ltr"':''}>`}</label>`;
const setPath=(o,p,v)=>{const k=p.split('.');let t=o;for(let i=0;i<k.length-1;i++)t=t[k[i]];t[k.at(-1)]=v};

const drawTab=()=>{
 $('admBar').hidden=tab==='req';
 if(!draft)draft=clone(C);
 if(tab==='txt'){
  admBody.innerHTML=`<div><div class="card"><h3>الواجهة</h3>${fld('العنوان الرئيسي','heroTitle',draft.heroTitle)}${fld('النص التعريفي','heroLead',draft.heroLead,1)}</div>
  <div class="card"><h3>من نحن والرؤية والرسالة</h3>${fld('من نحن (الفقرة الأولى)','about1',draft.about1,1)}${fld('من نحن (الفقرة الثانية)','about2',draft.about2,1)}${fld('الرؤية','vision',draft.vision,1)}${fld('الرسالة','mission',draft.mission,1)}</div>
  <div class="card"><h3>التحديات التي نعالجها</h3>${draft.problems.map((p,i)=>fld('التحدي '+(i+1),'problems.'+i,p)).join('')}<div class="row"><button class="mini" data-act="addProb">+ أضف تحديًا</button>${draft.problems.length?'<button class="mini del" data-act="delProb">احذف آخر تحدٍ</button>':''}</div></div>
  <div class="card"><h3>بيانات التواصل</h3><p class="hint">تظهر في أسفل الموقع. رقم الواتساب يتيح للزائر إرسال طلبه مباشرة إذا لم يُحفظ في الموقع.</p><div class="two">${fld('رقم الواتساب (مع رمز الدولة)','contact.whatsapp',draft.contact.whatsapp,0,1)}${fld('رقم الهاتف','contact.phone',draft.contact.phone,0,1)}</div>${fld('البريد الإلكتروني','contact.email',draft.contact.email,0,1)}</div></div>`;
 }else if(tab==='svc'){
  admBody.innerHTML=`<div>${draft.services.map((s,i)=>`<div class="card${s.visible===false?' off':''}">
   <div class="row" style="justify-content:space-between"><b style="font-family:'Readex Pro'">${i+1}. ${esc(s.n)||'خدمة جديدة'}</b><div class="row">
    ${s.id===FREE_DIAGNOSIS_ID?'<span class="mini">تظهر أولًا دائمًا</span>':`<button class="mini" data-act="up" data-i="${i}" ${i>1?'':'disabled'} aria-label="تحريك لأعلى">↑</button><button class="mini" data-act="down" data-i="${i}" ${i<draft.services.length-1?'':'disabled'} aria-label="تحريك لأسفل">↓</button>
    <button class="mini" data-act="vis" data-i="${i}">${s.visible===false?'إظهار في الموقع':'إخفاء من الموقع'}</button><button class="mini del" data-act="del" data-i="${i}">حذف</button>`}</div></div>
   ${fld('اسم الخدمة',`services.${i}.n`,s.n)}${fld('وصف مختصر',`services.${i}.d`,s.d,1)}
   <div class="two">${fld('السعر (مثال: 2,500 ريال)',`services.${i}.price`,s.price||'')}${fld('ملاحظة تحت السعر (اختياري)',`services.${i}.priceNote`,s.priceNote||'')}</div>
   <div class="row"><span class="hint">مناسبة لـ:</span>${Object.entries(AUD).map(([k,l])=>`<label class="mini"><input type="checkbox" data-aud="${k}" data-i="${i}" ${(s.a||[]).includes(k)?'checked':''}> ${l}</label>`).join('')}
   <label class="hint">الأيقونة <select class="mini" data-icon="${i}">${Object.entries(ICONS).map(([k,[l]])=>`<option value="${k}" ${s.icon===k?'selected':''}>${l}</option>`).join('')}</select></label></div>
  </div>`).join('')}<button class="add" data-act="addSvc">+ أضف خدمة جديدة</button></div>`;
 }else drawReqs();
};
admBody.addEventListener('input',e=>{const p=e.target.dataset.p;if(!p)return;setPath(draft,p,e.target.value);markDirty()});
admBody.addEventListener('change',async e=>{
 const t=e.target;
 if(t.dataset.aud){const s=draft.services[+t.dataset.i];s.a=(s.a||[]).filter(x=>x!==t.dataset.aud);if(t.checked)s.a.push(t.dataset.aud);markDirty()}
 else if(t.dataset.icon){draft.services[+t.dataset.icon].icon=t.value;markDirty()}
 else if(t.dataset.st){await setStatus(t.dataset.u,t.dataset.r,t.value)}
});
admBody.addEventListener('click',e=>{
 const b=e.target.closest('[data-act],[data-sf]');if(!b)return;
 if(b.dataset.sf){stFilter=b.dataset.sf;drawReqs();return}
 const a=b.dataset.act,i=+b.dataset.i,S=draft.services;
 if(a==='up'){[S[i-1],S[i]]=[S[i],S[i-1]]}
 else if(a==='down'){[S[i+1],S[i]]=[S[i],S[i+1]]}
 else if(a==='vis'){S[i].visible=S[i].visible===false}
 else if(a==='del'){if(b.dataset.sure){S.splice(i,1)}else{b.dataset.sure='1';b.textContent='اضغط للتأكيد';return}}
 else if(a==='addSvc'){S.push({id:'s'+uid(),icon:'buoy',n:'',d:'',a:['startup','sme'],price:'',visible:true})}
 else if(a==='addProb'){draft.problems.push('')}
 else if(a==='delProb'){draft.problems.pop()}
 else if(a==='copy'){navigator.clipboard.writeText(b.dataset.v).then(()=>b.textContent='تم النسخ',()=>b.textContent='تعذّر النسخ');return}
 markDirty();drawTab();
});

const watchRequests=()=>{
 const t=setTimeout(()=>{if(!REQ.length&&tab==='req'&&!adm.hidden)admBody.innerHTML='<div class="empty">تعذّر تحميل الطلبات حاليًا.</div>'},10000);
 DB.collection('requests').onSnapshot(snap=>{
  clearTimeout(t);
  REQ=snap.docs.flatMap(d=>((d.data()||{}).items||[]).map(r=>({...r,_u:d.id}))).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  const n=REQ.filter(r=>(r.status||'جديد')==='جديد').length;$('newCount').hidden=!n;$('newCount').textContent=n;
  if(!adm.hidden&&tab==='req')drawReqs();
 },()=>clearTimeout(t));
};
const fmt=iso=>{try{return new Date(iso).toLocaleString('ar-SA-u-nu-latn',{dateStyle:'medium',timeStyle:'short'})}catch(_){return ''}};
const drawReqs=()=>{
 const count=s=>REQ.filter(r=>s==='الكل'||(r.status||'جديد')===s).length;
 const shown=REQ.filter(r=>stFilter==='الكل'||(r.status||'جديد')===stFilter);
 admBody.innerHTML=`<div><div class="stats">${['الكل',...STATUSES.slice(0,3)].map(s=>`<button data-sf="${s}" aria-pressed="${stFilter===s}"><b>${count(s)}</b><span>${s==='الكل'?'كل الطلبات':s}</span></button>`).join('')}</div>
 ${shown.length?shown.map(r=>`<div class="card rq"><div><h4>${esc(r.name)}، ${esc(r.company)}</h4><div class="meta">${esc(r.service)} · ${esc(r.type)}${r.size?' · '+esc(r.size)+' موظف':''} · ${esc(fmt(r.createdAt))}</div></div>
  <select class="mini" data-st="1" data-u="${esc(r._u)}" data-r="${esc(r.id)}" aria-label="حالة الطلب">${STATUSES.map(s=>`<option ${s===(r.status||'جديد')?'selected':''}>${s}</option>`).join('')}</select>
  <div class="when"><b>الأوقات المناسبة:</b> ${esc((r.days||[]).join('، ')||'—')} · ${esc((r.windows||[]).join('، ')||'—')}${(r.dates||[]).length?' · مواعيد محددة: '+esc(r.dates.map(d=>d.date+' '+d.win).join('، ')):''} · ${esc(r.mode)}</div>
  ${r.need?`<div class="meta" style="grid-column:1/-1">${esc(r.need)}</div>`:''}
  <div class="row" style="grid-column:1/-1"><span class="meta" dir="ltr">${esc(r.phone)}</span><button class="mini" data-act="copy" data-v="${esc(r.phone)}">نسخ الجوال</button><span class="meta" dir="ltr">${esc(r.email)}</span><button class="mini" data-act="copy" data-v="${esc(r.email)}">نسخ البريد</button></div>
 </div>`).join(''):`<div class="empty">${REQ.length?'لا توجد طلبات بهذه الحالة.':'لا توجد طلبات بعد. ستظهر هنا فور إرسال أي عميل لنموذج الطلب.'}</div>`}</div>`;
};
const setStatus=async(u,rid,st)=>{
 try{const ref=DB.doc('requests/'+u);const s=await ref.get();if(!s.exists)return;const items=(s.data().items||[]).map(r=>r.id===rid?{...r,status:st}:r);await ref.update({items})}
 catch(_){alertBar('تعذّر تحديث حالة الطلب.')}
};
const alertBar=m=>{const e=document.createElement('div');e.className='empty';e.textContent=m;admBody.prepend(e)};

render();setupForm();boot();
}
