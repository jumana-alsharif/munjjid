(function(){
'use strict';
const D=globalThis.ASSESSMENT_DATA;
const toolIndex={"load":34,"process":36,"roles":26,"network":22,"psych":19,"engagement":21,"rewards":33,"gap":31,"growth":7,"ready":20,"metrics":43};
const reviewGroup=(ids,resp={},known={})=>{
const ids0=new Set(ids),on=(...k)=>k.some(v=>ids0.has(v)), result={next:[],checks:[],tools:[],guard:[],out:[],notes:[],keep:[],delay:false,actual:false,attention:false}, add=(k,x)=>{if(!result[k].includes(x))result[k].push(x)}
const note=x=>add("notes",x),guard=x=>add("guard",x),excluded=x=>add("out",x),tool=(...t)=>t.forEach(v=>add("tools",v)),check=x=>add("checks",x),keep=(x,actual=true)=>{add("keep",x);result.actual||=actual}
const ask=key=>{const a=known[key]||resp[key];if(!a?.length){add('next',key);return []}return a},has=(a,...k)=>a.some(z=>k.includes(z))
if(on('short')){
 result.actual=true
 const ans=ask('timeReason')
 if(has(ans,'usual','peak')){keep('short');tool('load');note(has(ans,'usual')?'نقارن المهام المتكرّرة بالوقت المتاح.':'نراجع أوقات ازدياد العمل دون تعميمها على بقية السنة.')}
 if(has(ans,'wait','colleague')){keep('short');tool('process');note('نتتبّع الانتظار قبل افتراض أن المهام أكثر من الوقت المتاح.')}
 if(has(ans,'unknown','other'))check('نستوضح موضع ضيق الوقت إذا كان سيغيّر الفحص.')
}
if(on('uneven')){keep('uneven');tool('load');note('نقارن توزيع المهام والوقت بين الأدوار، دون تقييم الأفراد.')}
if(on('founder')){keep('founder');tool('load');note('نراجع وقت المتابعة والتطوير. لا نستنتج أنّ العمل يتوقّف بغياب المؤسّس.')}
if(on('schedule','balance')){if(on('schedule'))keep('schedule');if(on('balance'))keep('balance');tool('process');if(on('schedule'))note('نتتبّع كيف يُعدّل الجدول ومتى يُبلّغ الفريق.');if(on('balance'))note('نراجع ملاءمة تنظيم المواعيد دون طلب تفاصيل الحياة الشخصية.')}
if(on('tired')){
 const a=ask("fatigue")[0]
 if(a==='special'||a==='both')excluded('التقييم الصحي للأفراد خارج الخدمة.')
 if(a==='org'||a==='both'){keep('tired');tool('process');note('نراجع تنظيم العمل وفترات الراحة. الإرهاق وحده لا يثبت زيادة عبء العمل.')}
 if(a==='unknown')check('نحدّد إن كان المطلوب مراجعة تنظيم العمل أم مساعدة صحية.')
}
if(on('fair')){
 result.actual=true
 const a=ask("fairArea")
 if(has(a,'incentive')){keep('fair');tool('rewards');note('نراجع طريقة تطبيق معايير التقدير دون الاطّلاع على مبالغ الرواتب.')}
 if(has(a,'schedule','opportunity')){keep('fair');tool('process');note('نراجع كيف توزّع المهام أو الفرص، دون افتراض وجود محاباة.')}
 if(has(a,'unknown','other'))check('نحتاج إلى تحديد نوع المعاملة، دون أسماء أو تفاصيل شخصية.')
}
if(on('blame','speak')){if(on('blame'))keep('blame');if(on('speak'))keep('speak',false);tool('psych');guard('تُراجع سرّية المشاركة قبل جمع الآراء. لا نطلب تحديد أسماء أو التحقيق في بلاغات.');note(on('blame')?'نراجع كيف يستجيب الفريق عند طرح المشكلات. الخشية من اللوم لا تثبت وقوعه.':'نستكشف فرص تحسين النقاش حتى مع غياب شكاوى حالية.')}
if(on('late')){keep('late');tool('network');result.delay=true;note('نراجع طريق وصول المعلومة. التأخّر وحده لا يثبت الخوف من اللوم.')}
if(on('unsureFollow')){keep('unsureFollow');tool('process');note('نراجع كيف تُتابَع المشكلة وكيف يُبلَّغ مَن أثارها. غياب الرد لا يثبت غياب المتابعة.')}
if(on('drive')){keep('drive');tool('engagement');note('نراجع الحماس دون افتراض رغبة في الاستقالة أو سبب محدّد.')}
if(on('report','follow','prep','inspect','investigate','safeOther','safeUnknown')){
 result.attention=true
 const org=on('report','follow','prep'),external=on('inspect','investigate'),mix=org&&external
 if(external)excluded('تتولّى الجهات المختصّة فحص السلامة الفنّي واعتماد إجراءات الوقاية والتحقيق في الحوادث.')
 let scope=mix?ask('safetyMix')[0]:org?'org':null
 if(scope==='unknown')check('نتحقّق من فائدة المراجعة التنظيمية بمفردها قبل اقتراح الفحص.')
 if(scope==='org'){
  if(on('report')){keep('report',false);tool('process','roles');note('نراجع مسار البلاغ وتوزيع مسؤوليات متابعته دون طلب تفاصيل واقعة.')}
  if(on('follow')){keep('follow');tool('process');note('نفحص العوائق أمام تطبيق إجراءات معتمدة، دون إصدار حكم على سلامتها.')}
  if(on('prep')){keep('prep',false);tool('roles');note('نراجع وضوح المهام عند الطوارئ دون اعتماد خطة السلامة.')}
 }
}
const changeOrg=on('grow','plan','stuck','expand','improve','measure')
let scope=on('implement')&&changeOrg?ask('implementMix')[0]:'org'
if(on('implement'))excluded('التنفيذ وتقديم التدريب خارج خدمة التشخيص.')
if(scope==='unknown')check('نستوضح هل يفيد تشخيص طريقة العمل بشكل مستقل عن التنفيذ.')
if(scope==='org'){
 if(on('grow')){keep('grow');tool('growth');note('نراجع ما لم يعد يناسب حجم العمل، ولا نستخدم النمو وحده دليلًا على وجود مشكلة.')}
 if(on('expand')){keep('expand',false);check('نحدّد ما تريد الجهة الحفاظ عليه عند التوسّع. لا نضيف فحصًا بسبب النمو وحده.')}
 if(on('plan')){keep('plan',false);tool('ready');note('نحدّد التغيير ومَن سيتأثّر به قبل استخدام الأداة. لا نفترض وقوع تعثّر.')}
 if(on('improve')){keep('improve',false);check('نستكشف ما ترغب الجهة في تحسينه. نؤجّل تقييم الجاهزية إلى أن يتحدّد التغيير المقصود.')}
 if(on('stuck')){
  result.actual=true
  const a=ask('rollout')
  if(has(a,'steps','double','slower','access','back','practice'))keep('stuck')
  if(has(a,'steps','double','slower','access','back'))tool('process')
  if(has(a,'steps'))note('نراجع وضوح الخطوات وكيف عُرضت على الفريق.')
  if(has(a,'access'))note('نراجع إتاحة الأدوات أو الصلاحيات، ونستفيد من إجابة الأنظمة للمسألة نفسها.')
  if(has(a,'practice')){tool('gap');note('نراجع فرص التعلّم والتطبيق قبل اقتراح تدريب.')}
  if(has(a,'double','slower'))note('نقارن خطوات العمل والوقت، ونفصل ازدواج المهام عن التجربة المؤقّتة المخطّط لها.')
  if(has(a,'back'))note('نراجع ما حدث عند العودة للطريقة السابقة، دون وصف ذلك بالمقاومة.')
  if(has(a,'unknown','other'))check('نستوضح موضع التعثّر دون افتراض نقص تدريب أو مقاومة للتغيير.')
 }
 if(on('measure')){
  const a=ask('measureGoal')
  if(a.includes('method')){keep('measure',false);tool('metrics');note('نراجع ارتباط المؤشّرات بالنتائج وطريقة قياسها.')}
  if(a.includes('trend'))excluded('متابعة التحسّن بعد التطبيق خدمة منفصلة عن التشخيص.')
  if(a.includes('cause'))excluded('إثبات أن التغيير هو سبب النتيجة يحتاج إلى تقييم متخصّص.')
  if(a.includes('unknown'))check('نوضّح ما إذا كان المطلوب مراجعة القياس أو متابعة النتائج أو إثبات السبب.')
 }
}
if(ids.some(i=>i.endsWith('Other')||i.endsWith('Unknown')))check('نستوضح المطلوب عند الحاجة. لا نرشّح أداة من هذه الإجابة وحدها.')
return result
};
const Flow=(()=>{
const Q=D.qs,I=D.inventory, uniq=a=>[...new Set(a)], intersects=(a,...keys)=>keys.some(k=>a.includes(k)),menuItems=Q.menu.a.map(o=>o[0])
const specialist='التنفيذ أو الخدمة المتخصّصة وحدها خارج نطاق التشخيص.'
const topicFor=(key,value)=>key==='unclear'?(D.wideNames[value]||value):value
const normalizeSearch=text=>text.normalize('NFKC').toLowerCase()
 .replace(/[\u0640\u064b-\u065f\u0670]/g,'').replace(/[أإآٱ]/g,'ا').replace(/[ىئ]/g,'ي').replace(/ة/g,'ه')
 .replace(/[^\p{L}\p{N}]+/gu,' ').trim()
// Match whole words and typed prefixes. A word such as "جودة" must
// never match the middle of "موجودة". Fold articles on both sides.
const searchWords=text=>normalizeSearch(text).split(' ')
 .map(word=>word.replace(/^(?:و?ال|و?لل)(?=..)/,''))
const fillers=new Set(['ما','في','مع','من','لا','عن','علي','عند','ولا','لم','مو','ابغي','نبغي','عندنا','فيه'])
const searchIndex=new Map(Q.menu.a.map(([id,label])=>{
 const follow=Q[I[id].q]?.a.map(([,text])=>text).join(' ')||''
 return [id,[label,D.topicTerms[id]||'',follow].map(searchWords)]
}))
function findTopics(q,query){
 if(!q.menu)return []
 const terms=uniq(searchWords(query).filter(t=>t.length>1&&!fillers.has(t)))
 if(!terms.length)return []
 const matches=q.a.flatMap(([id,label])=>{
   if(!searchIndex.has(id)||q.solo.includes(id)||id==='extra')return []
   const parts=searchIndex.get(id)
   let rank=0,partial=false
   for(const word of terms){
     const exact=parts.findIndex(words=>words.includes(word))
     if(exact>=0){rank+=exact;continue}
     const prefix=parts.findIndex(words=>words.some(token=>token.startsWith(word)))
     if(prefix<0)return []
     partial=true
     rank+=parts.length+prefix
   }
   return [{id,label,rank,partial}]
 })
 // Prefer complete words. Prefix matching is a fallback for incomplete input.
 const complete=matches.filter(m=>!m.partial)
 return (complete.length?complete:matches).sort((a,b)=>a.rank-b.rank)
}
const otherOptions={
 unclear:['other'],strength:['6'],risk:['5'],waitQ:['5'],direction:['4'],board:['6'],resultFocus:['5'],set_time:['timeOther'],
 set_trust:['trustOther'],set_safe:['safeOther'],set_change:['changeOther'],timeReason:['other'],fairArea:['other'],
 rollout:['other'],gapQ:['5'],rewardQ:['4'],hiringQ:['7'],startQ:['6'],keepQ:['6'],volQ:['8'],reachQ:['4'],
 complaintQ:['4'],trustQ:['4'],payStep:['6','4'],buyQ:['7'],costQ:['other'],resourcesQ:['4'],infoQ:['8'],systemQ:['7'],
 reportQ:['6'],continuityQ:['7']
}
function detailGuard(key,answer){
 if(key==='infoQ'&&answer.includes('7'))return 'protect'
 if(key==='set_trust'&&intersects(answer,'blame','speak','silence'))return 'sensitive'
}
function allowsText(key,answer,safety){
 if(safety.length||detailGuard(key,answer))return false
 if(key==='effects')return answer.includes('other')
 if(key==='otherKind')return !answer.includes('4')
 return (otherOptions[key]||[]).some(v=>answer.includes(v))
}
function strengthProfile(answer,skipped=[]){
 const profile={good:[],improve:[],unknown:[]}
 for(const [id,cat,label] of D.strengthAreas){
   const key=answer.includes('7')||skipped.includes(id)?'unknown':answer.includes(id)?'good':'improve'
   profile[key].push({id,cat,label})
 }
 return profile
}
function valid(q,a){
 if(!Array.isArray(a)||!a.length||a.length!==uniq(a).length||(!q.multi&&a.length>1))return false
 if(a.some(x=>!q.a.some(o=>o[0]===x)))return false
 if(a.length>1&&a.some(x=>(q.solo||[]).includes(x)))return false
 return true
}
function toggle(q,answer,v){
 if(!q.a.some(o=>o[0]===v))return answer.slice()
 if(!q.multi)return [v]
 if(answer.includes(v))return answer.filter(s=>s!==v)
 if(q.solo?.includes(v))return [v]
 return answer.filter(s=>!q.solo?.includes(s)).concat(v)
}
const item=(key,tx,mode='now')=>({key,tx,mode,main:[],verify:[],notes:[],answers:[],outside:[],state:'review',delay:false,rolesKnown:false,condition:'',partial:false})
function read(seq){
 const result={hist:[],issues:[],positive:[],alerts:[],effects:[],context:[],next:null,done:false,selected:[],general:false,safety:[],hidden:[],unused:0}
 const {hist,issues,alerts}=result
 let pos=0,need='',combinedTopic='',isMany=false,scopeStage='البداية',freeScope=false
 const postponed=new Set()
 const pause={},skip={}
 function ask(key,x=null,config={}){
  const proto=Q[key]
  if(!proto)throw Error('missing '+key)
  const id=config.id||(x?x.key+'/':'')+key
  const q={...proto,...config,id,key,section:scopeStage,who:x?.tx||'',defer:!!x&&isMany&&!config.lock,issue:x?.key||''}
  q.parkable=!!q.menu||key==='unclear'
  if(q.menu&&config.filter)q.a=proto.a.filter(([k])=>!config.filter.includes(k))
  const prior=hist.find(h=>h.key===key&&h.answer?.length&&h.who&&q.who&&h.who!==q.who&&!h.deferred&&!postponed.has(h.issue)&&!h.answer.includes('covered')&&valid(q,h.answer))
  if(prior&&key!=='scope'){
    q.previous={label:prior.who,answer:prior.answer}
    if(prior.text&&allowsText(key,prior.answer,result.safety))q.previous.text=prior.text
  }
  const incoming=seq[pos]
  if(!incoming||incoming.id!==id||(!(q.defer&&incoming.defer)&&!valid(q,incoming.answer))){
    result.next=q;throw pause
  }
  pos++
  const answer=incoming.defer&&q.defer?[]:incoming.answer.slice()
  const options=q.a.map(o=>o[0]),shown=q.menu?uniq([...(incoming.shown||[]),...answer]).filter(s=>options.includes(s)):options
  const labels=answer.map(v=>q.a.find(o=>o[0]===v)[1])
  const parked=q.parkable?uniq((incoming.parked||[]).filter(k=>answer.includes(k)&&I[topicFor(key,k)])):[]
  if(parked.length<answer.length)parked.forEach(k=>postponed.add(topicFor(key,k)))
  const extraText=(incoming.text||'').trim().slice(0,140)
  const guard=detailGuard(key,answer)
  if(guard)flag(guard)
  const details={id,key,t:q.t,parked,issue:x?.key||'',nav:q.menu?uniq(q.a.map(([k])=>I[k]?.cat).filter(k=>k&&!['res','misc'].includes(k))).length:0,section:scopeStage,who:q.who,answer,labels,shown,choices:q.a.length,menu:!!q.menu,deferred:!answer.length,reused:!!(q.previous&&incoming.reuse&&answer.join()===q.previous.answer.join())}
  if(extraText&&allowsText(key,answer,result.safety)&&!(key==='unclear'&&parked.includes('other'))){details.text=extraText;if(x&&!x.wording)x.wording=extraText}
  if(key==='strength'){
    details.skipped=incoming.skipped||[]
    if(details.skipped.length&&answer.includes('none'))details.labels=[D.remainingStrengths]
    result.strengths=strengthProfile(answer,details.skipped)
  }
  if(key==='strength'||q.menu)details.expand=!!incoming.expand
  if(q.parkable&&incoming.study)details.study=true
  hist.push(details)
  if(!answer.length)throw skip
  if(x){const entry={key,labels,answer,reused:details.reused};if(details.text)entry.text=details.text;x.answers.push(entry)}
  return answer
 }
 const add=x=>{if(!issues.some(y=>y.key===x.key))issues.push(x);return x}
 const has=k=>result.selected.includes(k)
 const stop=(x,state,why)=>{x.state=state;x.notes.push(why)}
 const mark=(x,txt)=>{x.outside.push(txt);x.partial=true}
 function outside(x,desc=specialist){x.outside.push(desc);x.state='out';x.main=[];x.verify=[]}
 const check=(x,why)=>{x.notes.push(why);if(!x.main.length)x.state=x.verify.length?'verify':'ask'}
 const flag=k=>{if(!result.safety.includes(k))result.safety.push(k)}
 function specialized(x,desc,opts={}){
  if(need==='study'&&!freeScope){x.scope='study';return true}
  const scopeQuestion=combinedTopic===x.key?D.combinedScope:{
    note:desc?'يراجع فريق مُنجد طريقة العمل. يتولّى مختصّ آخر '+desc+'.':Q.scope.note
  }
  const a=ask('scope',x,{...scopeQuestion,...opts})[0]
  x.scope=a
  if(a==='external'){
    const reason=combinedTopic===x.key?'التشخيص لا يشمل تنفيذ الحلّ.':desc?'يحتاج هذا الجزء إلى مختصّ يتولّى '+desc+'.':specialist
    outside(x,reason);return false
  }
  if(a==='partial'){mark(x,desc||'التنفيذ أو الخدمة المتخصّصة');return true}
  if(a!=='study'){stop(x,'ask','نحتاج إلى توضيح فائدة فحص طريقة العمل بمفرده.');return false}
  return true
 }
 function clarify(x,why){stop(x,'ask',why)}
 function take(x,...tools){x.main.push(...tools)}
 function maybe(x,...tools){x.verify.push(...tools)}
 function approval(x){
  const ans=ask('waitQ',x)[0]
  if(ans==='1'){take(x,26);x.rolesKnown=true;x.notes.push('يكفي غموض صاحب الصلاحية إذا أمكن الفحص والتسعير.')}
  if(ans==='2'){x.authorityAbsence=true;maybe(x,40);x.state='verify'}
  if(ans==='7'){take(x,36);x.notes.push('ازدحام صاحب القرار لا يثبت غيابه؛ نراجع مسار الموافقة.')}
  if(ans==='3'||ans==='4'){take(x,36);if(ans==='4')x.delay=true}
  if(ans==='5'||ans==='6')clarify(x,'نستوضح آخر خطوة مؤكّدة في الطلب.')
 }
 function detail(x,k){
  const q=key=>ask(key,x)
  // A direct topic or an earlier answer can already cover part of a broad question.
  // Let visitors confirm that overlap without having to invent another difficulty.
  function distinct(key,direct,earlier={}){
    const known=Object.entries(direct).filter(([,topic])=>has(topic))
    for(const [value,[question,option]] of Object.entries(earlier)){
      const previous=hist.find(h=>h.key===question&&h.answer.includes(option)&&!postponed.has(h.issue))
      if(previous)known.push([value,previous.issue])
    }
    if(!known.length)return q(key)
    const def=Q[key],a=def.a.filter(([id])=>!known.some(([v])=>v===id))
    const notes=known.map(([v,topic])=>{
      const label=def.a.find(([id])=>id===v)[1].replace(/\.$/,'')
      return postponed.has(topic)?'«'+label+'» موضوع مؤجّل باختياركم.':'سبق أن اخترتم «'+label+'».'
    })
    const solo=[...def.solo]
    if(known.some(([,topic])=>!postponed.has(topic))){
      a.unshift(['covered','هذا كل ما قصدناه. لا نريد إضافة شيء هنا.'])
      solo.push('covered')
    }
    const all=ask(key,x,{a,solo,note:notes.join(' ')})
    if(all.includes('covered')){x.omit=true;return []}
    return all
  }
  function topicDetails(key,related){
    const all=distinct(key,related)
    // Keep all selections in history, but give each independent subject its own outcome.
    x.related=Object.entries(related).filter(([v])=>all.includes(v)).map(([,id])=>id)
    const own=all.filter(v=>!related[v])
    const detail=x.answers.at(-1)
    detail.labels=detail.labels.filter((_,i)=>!related[all[i]])
    detail.answer=own
    x.omit=!own.length
    return own
  }
  const only=key=>q(key)[0]
  const t=(...ids)=>take(x,...ids),v=(...ids)=>maybe(x,...ids)
  const askMore=note=>clarify(x,note),n=txt=>x.notes.push(txt)
  const base=I[k],sc=(desc=base.boundary)=>x.scope?true:specialized(x,desc)
  const off=txt=>outside(x,txt)
  const hard=()=>{x.rolesKnown=true}
  const noteRisk=()=>{x.mode='risk'}
  function rolesFrom(a){
    if(intersects(a,'1','2','3','5'))t(26)
    if(a.includes('4'))t(36)
    if(intersects(a,'1','2'))v(30)
    if(intersects(a,'3','5'))v(11)
    if(a.includes('4'))v(22,26)
    if(!x.main.length)askMore('نستوضح نوع المسؤولية دون افتراض وقوع خطأ.')
    hard()
  }
  function absenceQ(){
    const a=only('absenceQ')
    if(a==='1'){t(36);v(40);x.delay=true}
    else if(['2','3'].includes(a))t(40)
    else {v(40);n('نحتاج إلى التحقّق من إمكان تغطية المهمة.')}
  }
  function tracking(){
    const a=q('handoffQ')
    if(a.includes('2')){t(26);v(36);hard()}
    if(a.includes('5'))askMore('نحدّد آخر خطوة معروفة في التسليم.')
    if(intersects(a,'1','3','4')){t(36);if(intersects(a,'1','3'))v(22);if(a.includes('4'))v(37)}
    n('غموض المتابعة لا يثبت ضياع الملف أو التأخّر.')
  }
  function future(){
    const a=k==='risk'?distinct('risk',{'3':'capacity'},{'1':['continuityQ','3'],'2':['continuityQ','6']}):q('risk')
    if(a.includes('1'))t(40)
    if(a.includes('2')){t(44);v(36)}
    if(a.includes('3')){t(41);v(34)}
    if(a.includes('4'))t(44)
    if(!x.main.length)askMore('لم يتّضح مؤشّر الخطر ولا يُستنتج وقوع ضرر.')
    noteRisk()
  }
  function infoSafety(){
    flag('protect')
    if(!sc('الاستجابة الأمنية أو إصلاح النظام'))return
    const a=only('privacyQ')
    if(a==='3')return askMore('نستوضح المطلوب فقط، دون تفاصيل الحادثة.')
    t(36)
    // The same answer covers a confirmed incident and a suspicion.
    // Keep the protection alert, without requesting details or presuming harm.
    x.mode=a==='1'?'improve':'explore'
    n(a==='1'?'نراجع إجراءات الحفظ والمشاركة.':'نراجع إجراءات الإبلاغ والتصعيد، دون معالجة الحادثة.')
  }
  function useRes(x,a){
    if(intersects(a,'1','4'))t(43)
    if(a.includes('2'))t(36)
    if(a.includes('3'))t(44)
    if(a.includes('margin')){
      v(36)
      n('نتحقّق من تغيّر خطوات العمل وحجم الطلبات دون احتساب الربح أو افتراض ارتفاع التكلفة.')
    }
    if(!x.main.length&&!x.verify.length)askMore('نحتاج لمعرفة النتيجة التي تريد الجهة فهمها.')
  }
  function captureScope(){
    if(freeScope||need==='mixed'||base.askScope||need==='unsure'&&base.boundary)return sc()
    return true
  }
  function auditScope(){return x.scope?true:sc()}
  if(need==='execute')return off(base.boundary?'يحتاج هذا الجزء إلى مختصّ يتولّى '+base.boundary+'.':specialist)
  if(!base.series&&!captureScope())return
  if(base.series){
    const picked=q(base.q),which=base.series
    let more={},r=reviewGroup(picked,more)
    for(let i=0;r.next.length&&i<12;i++){
     let id=r.next[0];more[id]=q(id);r=reviewGroup(picked,more)
    }
    if(r.next.length)throw Error('incomplete group')
    if(r.attention)flag('safe')
    if(r.guard.length)flag('sensitive')
    if(which==='trust'&&picked.includes('silence')){r.checks.push('نفهم طريقة طرح الملاحظات دون نسبة السكوت إلى الخوف.');v(19,22);flag('sensitive');r.actual=true}
    if(need==='mixed'&&!r.out.length&&!['safe','change'].includes(which)&&(!more.fatigue||picked.length>1)&&!auditScope())return
    x.mode=r.actual?'now':(picked.includes('plan')||picked.includes('prep')?'risk':'improve')
    x.delay=r.delay
    t(...r.tools.map(s=>toolIndex[s]).filter(Boolean))
    r.out.forEach(z=>mark(x,z))
    x.notes.push(...r.notes,...r.guard,...r.checks)
    if(r.out.length&&!r.keep.length&&!r.checks.length&&!x.main.length&&!x.verify.length)x.state='out'
    else if(!x.main.length&&!x.verify.length)askMore('نستوضح ما تريد الجهة فهمه قبل حسم الملاءمة.')
    if(picked.includes('grow'))x.growthKnown=true
    if(which==='trust'&&picked.includes('late'))x.delay=true
    if(which==='time'&&more.timeReason?.includes('usual'))n('قد تكون هناك مهام معلّقة أو وقت إضافي. لا نستنتج أيّهما من إجابة مشتركة.')
    if(which==='change'&&more.rollout?.includes('slower'))n('زيادة زمن التنفيذ لا تثبت وحدها تجاوز الموعد.')
    x.parts={picked,more}
    if(picked.some(v=>v.endsWith('Other')))n('راجِع ما بقي غير موصوف دون إدخاله في عرض السعر.')
    if(x.state==='out')x.partial=false
    return
  }
  let a
  switch(k){
   case 'miss':case 'decline':useRes(x,q('resultFocus'));break
   case 'measure':
    a=q('evidence')
    if(a.includes('1'))t(43)
    if(a.includes('2'))mark(x,'متابعة التحسّن بعد التطبيق خدمة منفصلة عن التشخيص.')
    if(a.includes('3'))mark(x,'إثبات أن الإجراء هو سبب النتيجة يحتاج إلى تقييم متخصّص.')
    if(!x.main.length){
      if(x.outside.length){x.state='out';x.partial=false}
      else askMore('نحدّد المطلوب من القياس أولًا.')
    }
    break
   case 'direction':
    a=q('direction');if(intersects(a,'1','2'))t(43);if(a.includes('3')){t(26);v(28);n('لا تُستخدم أداة توافق المؤسّسين إلا إذا كان الاختلاف بين الشركاء المؤسّسين.')}
    if(!x.main.length)askMore('نحدّد موضع الاختلاف دون الفصل في نزاع.')
    break
   case 'priority':
    a=only('priorityQ');if(a==='1'||a==='4'){v(43);x.condition='priority'}
    else if(a==='2'){v(26,27)}else if(a==='3')v(43);else if(a==='5')t(43);else askMore('نستوضح ما بقي معلّقًا.')
    break
   case 'meet':a=q('monthly');if(intersects(a,'1','2','3'))t(35);if(a.includes('3'))v(26);break
   case 'board':
    a=q('board');if(intersects(a,'1','2')){t(26);hard()}if(intersects(a,'3','4','5'))t(36);if(intersects(a,'3','4'))x.delay=true
    if(a.includes('8'))t(35)
    if(!x.main.length)askMore('لم يتّضح موضع التعثّر بين المجلس والإدارة.')
    break
   case 'metric':
    a=q('metricFocus');if(a.includes('1'))t(43);if(a.includes('2'))t(36);if(a.includes('3'))t(33)
    if(!x.main.length)askMore('نراجع ما تريد الجهة فهمه من الأرقام، دون افتراض أثر الحوافز.')
    break
   case 'ownership':rolesFrom(q('roleDetail'));break
   case 'delegate':
    hard();n('نراجع التفويض كما يُمارَس. لا نسأل عن البديل إذا لم يُذكر غياب صاحب القرار.');break
   case 'approval':approval(x);break
   case 'track':tracking();break
   case 'boss':case 'broadLeave':absenceQ();break
   case 'partner':
    a=only('partnerQ')
    if(a==='1'){t(26);hard()}else if(a!=='5')t(36)
    if(a==='5')n('نستوضح موضع التعثّر في التنسيق.')
    break
   case 'workCrowd':
    a=q('timeReason')
    if(intersects(a,'usual','peak'))t(34)
    if(intersects(a,'wait','colleague'))t(36)
    if(!x.main.length)askMore('نحدّد أين يضيق الوقت أولًا.')
    break
   case 'performance':
    a=q('gapQ');if(a.includes('1'))t(30)
    if(a.includes('2'))t(31)
    if(a.includes('3'))v(34,31)
    if(a.includes('4'))v(36,31)
    if(!x.main.length&&!x.verify.length)askMore('نحدّد عائق الأداء دون تقييم شخص بعينه.')
    break
   case 'reward':a=q('rewardQ');if(intersects(a,'1','2','3'))t(33);n('نراجع معايير التقدير واتساقها دون رواتب أو استحقاقات فردية.');break
   case 'hire':
    a=q('hiringQ');if(a.includes('1')){t(30);x.delay=true}
    if(intersects(a,'1','3','4','5','6'))t(39)
    if(a.includes('6'))v(42)
    if(a.includes('2')){v(39);n('قلّة المتقدّمين لا تكشف سبب المشكلة. توفير المرشّحين خارج الخدمة.')}
    if(!x.main.length&&!x.verify.length)askMore('نحدّد المرحلة التي يتعثّر فيها التوظيف.')
    break
   case 'onboard':
    a=q('startQ');if(intersects(a,'1','2','3','4','5','hardware'))t(42);if(intersects(a,'2','hardware'))x.delay=true
    if(a.includes('3'))v(31);
    if(!x.main.length)askMore('نستوضح ما يلاحظونه في تهيئة الموظّفين الجدد.');break
   case 'keep':
    a=topicDetails('keepQ',{'5':'retentionRisk'})
    if(intersects(a,'1','2','3'))t(38)
    if(a.includes('2'))n('الاستقالة المبكرة لا تثبت قصور الاختيار أو التهيئة.')
    if(a.includes('4'))v(40,38)
    if(!x.omit&&!x.main.length&&!x.verify.length)askMore('لم يتّضح ما يشغل الجهة بشأن المغادرة.')
    break
   case 'retentionRisk':
    a=only('retentionQ');x.verify=[]
    if(a==='1')t(40);else if(a==='2')v(21)
    else if(a==='3')off('لا نتوقّع استقالة أفراد بعينهم.')
    else askMore('نراجع الخطر الذي ترغب الجهة في فهمه.');break
   case 'skills':
    a=q('skillsQ')
    if(a.includes('1'))t(30,39)
    if(a.includes('2'))t(42,31)
    if(a.includes('3')){v(20,31);n('تغيّرت المتطلّبات بعد التعيين. نراجع التغيير قبل إسناد الفجوة إلى الاختيار.')}
    if(a.includes('4'))t(30)
    if(a.includes('5'))askMore('غياب المعلومة عن المجيب لا يعني أن الجهة لم تحدّد المتطلّب.')
    break
   case 'vol':
    a=q('volQ')
    if(intersects(a,'1','2','3','4','5','6','schedule')){x.mode='now';v(36)}
    if(intersects(a,'3','4'))v(26)
    if(a.includes('6'))n('إتمام الفرصة وعدم العودة يختلف عن الانقطاع خلالها.')
    if(a.includes('7')){if(!x.verify.length)noteRisk();n('نراجع احتمال عدم التغطية بما يلائم التطوّع.');v(41)}
    n('نراجع ملاءمة الفحص للتطوّع قبل الاختيار. لا تُطبّق تهيئة الموظّفين تلقائيًا.')
    if(!x.verify.length)askMore('نستوضح جانب التجربة الذي ترغب الجهة في مراجعته.')
    break
   case 'demand':case 'reach':
    a=q(base.q);if(intersects(a,'2','3')||k==='demand'&&a.includes('4'))t(37,36)
    if(a.includes('1')){v(44);n('نحدّد هل تغيّر الوصول إلى الجمهور. دراسة السوق خارج الخدمة.')}
    if(!x.main.length&&!x.verify.length)askMore('نحتاج إلى تحديد موضع تراجع الإقبال دون افتراض سببه.')
    break
   case 'fit':
    a=q('fitQ');if(intersects(a,'1','2')){t(37);x.mode='now'}
    if(a.includes('3'))v(37)
    if(a.includes('4')&&!auditScope())return
    if(a.includes('4'))v(37)
    n('لا نستنتج رأي المستفيدين من رواية الفريق وحدها.')
    if(!x.main.length&&!x.verify.length)askMore('نحدّد هدف المراجعة قبل اختيار طريقة الفحص.')
    break
   case 'complain':
    a=q('complaintQ')
    if(intersects(a,'1','2','3'))t(37,36)
    if(a.includes('1'))v(26)
    if(a.includes('2'))n('لا نستنتج حدوث تأخّر من خيار يشمل أيضًا الإغلاق دون نظر.')
    if(!x.main.length)askMore('نتحقّق من موضع التعثّر في متابعة الشكوى.')
    break
   case 'confidence':
    a=q('trustQ')
    if(a.includes('1')){t(37);x.mode='now'}
    else if(intersects(a,'2','3'))noteRisk()
    if(intersects(a,'2','3'))v(37)
    if(a.includes('2'))n('تغيّر التعامل وحده لا يثبت فقدان الثقة.')
    if(!x.main.length&&!x.verify.length)askMore('نستوضح ما أثار القلق.')
    break
   case 'pay':
    a=only('payQ')
    if(a==='1'||a==='3'){
      const p=ask('payStep',x,a==='3'?{t:'في المواعيد التي توفّر فيها المبلغ كاملًا، ما الخطوة التي بقيت قبل السداد؟'}:{})[0]
      if(p==='1')approval(x)
      else if(p==='2')t(36)
      else if(p==='3'){if(!auditScope())return;v(36)}
      else if(p==='6'){v(36);n('نراجع اختلاف خطوة السداد بين الحالات.')}
      else {v(36);n('نراجع آخر خطوة معلومة في الصرف.')}
      if(a==='3'&&x.state!=='out')mark(x,'أيّ تقييم لكفاية السيولة في الدفعات التي لم يتوفّر لها المبلغ.')
    }else if(a==='2'){
       x.delay=false;if(!auditScope())return;v(36);x.condition='payment';n('لم يتوفّر المبلغ في أيّ موعد. نتحقّق من وجود مسألة إجرائية مستقلّة. تقدير كفاية السيولة خارج الخدمة.')
    }else askMore('نستوضح توفّر المبلغ عند الاستحقاق. الرصيد وحده لا يحسم الإتاحة.')
    break
   case 'fund':
    a=only('fundQ')
    if(a==='5'){noteRisk();x.tx='نخشى ألّا يتجدّد التمويل.';v(44)}
    else if(a==='6')askMore('لم تتّضح مرحلة التمويل.')
    else {if(!auditScope())return;v(36,44)}
    break
   case 'buy':
    a=only('buyQ')
    if(['1','3'].includes(a))t(36)
    else if(a==='9'){if(!auditScope())return;v(36);n('نراجع اختلاف حالات التوريد بين المورّدين أو الطلبات.')}
    else if(a==='7'&&x.wording){if(!auditScope())return;v(36);n('نراجع الاختلاف الذي وصفتموه في التوريد.')}
    else if(a==='5'||a==='7')askMore('نحتاج معرفة آخر خطوة في طلب الشراء.')
    else {if(!auditScope())return;v(36);n('لا يعني تأخّر المورّد وجود خلل داخلي.')}
    break
   case 'facility':
    a=only('facilityQ')
    if(['3','4'].includes(a))t(36)
    else if(a==='7')v(36)
    else if(a==='5')askMore('لم يتّضح ما حدث عند الحاجة إلى المورد.')
    else {if(!auditScope())return;v(36)}
    break
   case 'cost':
    a=q('costQ')
    if(a.length===1&&a[0]==='volume')x.mode='explore'
    x.extraEffort=a.includes('effort')
    if(intersects(a,'material','redo','effort'))t(36)
    else if(intersects(a,'rate','volume')){v(36);n('نراجع ما تغيّر في العمل قبل نسبة الزيادة إلى خلل داخلي. تحليل الربحية للمختص المالي.')}
    else askMore('نحدّد موضع الزيادة دون طلب أرقام أو مستندات مالية.')
    break
   case 'resources':
    a=q('resourcesQ')
    if(intersects(a,'1','2','3')){t(36);if(a.includes('1'))v(31)}
    else askMore('لم يتّضح المورد الذي ترغب الجهة في فحص استخدامه.')
    break
   case 'cash':n('لا نقيّم السيولة. يلزم تحديد إجراء تنظيمي يستحقّ الفحص بمفرده.');break
   case 'info':
    a=topicDetails('infoQ',{'6':'track','7':'privacy'})
    if(intersects(a,'1','2','3','4','5'))t(36)
    if(a.includes('3')){t(22);x.delay=true}
    if(a.includes('5'))n('نراجع تعريف المؤشّر والمصدر قبل الحكم على دقّة الأرقام.')
    if(!x.main.length&&!x.verify.length&&!x.omit)askMore('نستوضح المعلومة المطلوبة.')
    break
   case 'tech':
    a=q('systemQ');if(intersects(a,'1','2','3','4','5'))t(36)
    if(a.includes('2'))v(26)
    if(a.includes('3'))v(31)
    if(a.includes('6')){t(40);n('نراجع تغطية العمل على النظام دون افتراض أنّ النظام تعطّل.')}
    if(!x.main.length&&!x.verify.length)askMore('نحدّد ما واجه المستخدمين أثناء إنجاز المهمة.')
    break
   case 'updates':
    a=only('updatesQ')
    if(a==='1')t(22)
    if(a==='2')t(36)
    if(a==='3'){t(36);v(20,31)}
    if(a==='4')askMore('نحدّد ما إذا وصل التحديث أو تعذّر تطبيقه.')
    break
   case 'privacy':infoSafety();break
   case 'report':
    a=q('reportQ')
    if(a.includes('1')&&!auditScope())return
    if(a.includes('1'))v(36)
    if(a.includes('2')){t(26);hard()}
    if(intersects(a,'3','4','5'))t(36)
    if(!x.main.length&&!x.verify.length)askMore('نستوضح موضع الصعوبة في إعداد التقرير أو تقديمه.')
    break
   case 'compliance':n('نراجع قناة الإبلاغ دون الاطّلاع على تفاصيل بلاغ أو تقييم الأشخاص.');break
   case 'ideas':
    a=only('whereIdea')
    if(a==='1')t(22)
    if(a==='2')t(26,36)
    if(a==='3')t(36)
    if(a==='4')askMore('نسأل عن الخطوة التي لم تكتمل. لا نفترض اعتماد التغيير.')
    break
   case 'continuity':
    a=distinct('continuityQ',{'2':'handoff'},{'3':['risk','1'],'6':['risk','2']})
    if(a.includes('1')){x.mode='now';absenceQ()}
    if(a.includes('2')){x.mode='now';t(36);v(22)}
    if(!intersects(a,'1','2')&&intersects(a,'3','4','5','6'))noteRisk()
    if(intersects(a,'3','4'))t(40)
    if(a.includes('4'))n('عدم معرفة جاهزية البديل يختلف عن عدم وجوده.')
    if(a.includes('5'))v(36)
    if(a.includes('6'))v(44,36)
    if(!x.main.length&&!x.verify.length)askMore('نستوضح ما قد يتعثّر عند الانقطاع.')
    break
   case 'external':
    a=only('externalQ')
    if(['1','2','3'].includes(a))t(44);if(a==='1')v(43);if(a==='2')v(36);if(a==='3')v(41)
    if(a==='5'&&!auditScope())return
    break
   case 'risk':future();break
   case 'extra':{
    a=only('otherKind')
    if(a==='2')future()
    else {x.mode=a==='1'?'now':a==='3'?'improve':'explore';askMore('نستوضح ما تريدون فحصه دون الحاجة إلى تفسير السبب.')}
    break}
   case 'repeatComplaints':n('نفحص مضمون الشكاوى المتكرّرة دون افتراض خلل في تسجيلها أو متابعتها.');break
   case 'problemSignal':case 'unknownState':
    askMore('نحتاج إلى موقف أو طلب أوضح قبل تحديد ما يمكن فحصه.');break
  }
 }

 function record(x,base){
   if(x.omit)return
   if(!x.parts||x.state==='out'){add(x);return}
   const {picked,more}=x.parts
   if(picked.length===1){
     if(x.state==='ask'){add(x);return}
     x.tx=Q[base.q].a.find(o=>o[0]===picked[0])[1]
     if(picked[0]==='measure'&&more.measureGoal?.includes('method'))x.tx='نريد معرفة مدى ملاءمة طريقة قياس التحسّن بعد التغيير.'
     if(picked[0]==='silence'||picked[0]==='blame')x.mode='now'
     if(picked[0]==='plan'||picked[0]==='prep')x.mode='risk'
     add(x);return
   }
   const stopOrg=more.safetyMix?.[0]||more.implementMix?.[0]
   const extKeys=['inspect','investigate','implement']
   for(const id of picked){
     const label=Q[base.q].a.find(o=>o[0]===id)[1]
     const z=item(x.key+'.'+id,label)
     z.source=x.key;z.axis=x.axis
     if(id.endsWith('Other'))z.wording=x.answers.find(h=>h.key===base.q)?.text
     const r=reviewGroup([id],more)
     z.mode=r.actual||id==='silence'?'now':['plan','prep'].includes(id)?'risk':'improve'
     z.growthKnown=id==='grow';z.delay=r.delay
     z.answers=x.answers.filter(a=>a.key!==base.q&&({short:['timeReason'],tired:['fatigue'],fair:['fairArea'],stuck:['rollout'],measure:['measureGoal']}[id]||[]).includes(a.key))
     z.notes.push(...r.notes,...r.guard,...r.checks)
     if(!extKeys.includes(id)&&stopOrg&&stopOrg!=='org'){
       if(stopOrg==='special')outside(z,specialist)
       else clarify(z,'لم يتّضح إن كانت مراجعة تنظيم العمل مفيدة بمفردها.')
     }else{
       take(z,...r.tools.map(t=>toolIndex[t]).filter(Boolean))
       if(id==='silence'){maybe(z,19,22);z.notes.push('السكوت لا يثبت الخوف من اللوم. نتحقّق من إمكان التحدّث بسرية.')}
       z.outside.push(...r.out)
       if(!z.main.length&&!z.verify.length)z.state=r.out.length&&!r.checks.length?'out':'ask'
       if(z.state!=='out'&&(r.out.length||x.scope==='partial')){
         z.partial=true
         if(!r.out.length&&x.scope==='partial')z.outside.push('التنفيذ أو الجانب المتخصّص.')
       }
     }
     if(id==='measure'&&more.measureGoal?.includes('method'))z.tx='نريد معرفة مدى ملاءمة طريقة قياس التحسّن بعد التغيير.'
     add(z)
   }
 }
 function registerTopics(keys){
   result.selected.push(...keys)
   // Apply safeguards to the whole selection before asking about its first topic.
   for(const key of keys){
     const base=I[key]
     if(base.safety)flag('safe')
     if(base.protect)flag(base.protect===1?'protect':'sensitive')
   }
 }
 function processSelection(list,more=false){
   let ids=list.slice()
   if(ids.includes('uncertain')){
     const allowed=Q.unclear.a.filter(([v])=>!has(topicFor('unclear',v)))
     const signs=ask('unclear',null,{a:allowed})
     ids=uniq(signs.map(v=>topicFor('unclear',v)))
   }
   ids=ids.filter(k=>!has(k)&&I[k])
   if(!ids.length)return
   registerTopics(ids)
   const active=ids.filter(k=>!postponed.has(k))
   const sole=active.length===1?I[active[0]]:null
   const selfDescribes=sole&&['safe','change'].includes(sole.series)
   freeScope=!!(sole&&!sole.series&&((sole.askScope||sole.boundary)&&(!need||more)||!need&&sole.q==='otherKind'))
   if(!freeScope&&!selfDescribes&&!need&&active.length){
     if(hist.at(-1).study)need='study'
     else{
       const a=Q.intent.a.map(option=>sole&&option[0]==='mixed'?['mixed','نريد فهم المشكلة والمساعدة في تنفيذ الحلّ.']:option)
       const stage=scopeStage;scopeStage='نوع المساعدة'
       try{need=ask('intent',null,{a})[0]}finally{scopeStage=stage}
       if(sole&&need==='mixed')combinedTopic=active[0]
     }
   }
   let remaining=active.length
   for(let index=0;index<ids.length;index++){
    const k=ids[index]
    isMany=remaining>1
    const base=I[k],x=item(k,base.tx,base.mode||'now')
    const sign=k==='problemSignal'?hist.find(h=>h.key==='unclear'&&h.answer.includes('other')):null
    if(sign?.text)x.wording=sign.text
    x.axis=base.axis
    x.main=base.tools.slice();x.verify=(base.check||[]).slice();x.delay=!!base.delay
    const before=issues.length
    try{if(postponed.has(k))throw skip;detail(x,k)}
    catch(e){
      if(e!==skip)throw e
      if(!postponed.has(k)){postponed.add(k);remaining--}
      issues.splice(before)
      const later=item(k,base.tx,base.mode)
      later.axis=base.axis
      stop(later,'later','يمكن العودة إلى هذا الموضوع. لم يُقيّم ولم يُسعّر.')
      for(const h of hist)if(h.issue===k)delete h.text
      if(sign)delete sign.text
      add(later)
      continue
    }
    record(x,base)
    if(x.omit)remaining--
    if(x.related?.length){
      registerTopics(x.related)
      ids.splice(index+1,0,...x.related)
      remaining+=x.related.length
    }
   }
 }
 const viable=x=>!['out','later','none'].includes(x.state)
 function wide(){
   result.general=true;scopeStage='المراجعة العامة'
   const goals=has('miss')?'known':ask('goals')[0]
   const proof=ask('goalCheck',null,goals==='5'?D.noGoals:{})[0]
   result.goals=hist.filter(h=>['goals','goalCheck'].includes(h.key)).map(h=>({title:h.key==='goals'?'أهداف الفترة':goals==='5'?'متابعة التقدّم':'التحقّق من الأهداف',label:h.labels[0]}))
   ask('strength')
   // Each explicit addition from the dashboard is a new selection. In
   // particular, do not overwrite an earlier situation found via "unclear".
   let more=hist.at(-1).expand,round=0
   while(more){
     const except=menuItems.filter(id=>has(id)||id==='uncertain'&&hist.some(h=>h.key==='unclear'))
     if(except.length===menuItems.length)break
     const config=round?{id:'generalMenu/'+(round+1),t:'ما المحاور الأخرى التي تودّون تفصيلها؟'}:{}
     const buckets=ask('generalMenu',null,{...config,filter:except})
     more=hist.at(-1).expand
     scopeStage='تفاصيل موضوعات المراجعة'
     // A previous execution-only request need not apply to a new subject.
     if(round&&need==='execute')need='mixed'
     processSelection(buckets,true)
     round++
   }
   result.canAdd=menuItems.some(id=>!has(id)&&(id!=='uncertain'||!hist.some(h=>h.key==='unclear')))
   // A general answer about targets is context, not an extra request for diagnosis.
   result.goalObservation=['2','3','5'].includes(goals)||proof==='3'
   if(result.goalObservation&&!['miss','decline','measure','metric'].some(has)){
     alerts.push('تُعرض معلومات الأهداف كما وردت. لم تطلب الجهة فحصها، فلا نضيف لها بندًا.')
   }
   if(goals==='4'||proof==='4'){
     alerts.push('لم تتّضح بعض معلومات الأهداف. لا نعتبر ذلك دليل نجاح أو إخفاق.')
     result.unknownGoals=true
   }
 }
 function finishApproval(x,eff){
   if(!x||!viable(x))return
   if(!eff.includes('none')){
     x.notes.push('لا نستنتج أثر الغياب من الآثار العامة. نتحقّق عند الحاجة من حالة هذه الموافقة دون إسناد أثر إليها.')
     x.state='verify';x.condition='absence'
     alerts.push('سؤال البديل لم يُطرح لأن غياب الأثر الإضافي عن الموافقة غير مؤكّد.')
     return
   }
   const alt=ask('approver',x,{lock:true})[0]
   x.verify=[]
   x.state='review'
   if(alt==='2'){take(x,36);maybe(x,40);x.notes.push('نراجع ما منع البديل المخوّل من إتمام الاعتماد في الوقت المطلوب.')}
   else if(alt==='3'){take(x,40);maybe(x,26)}
   else if(alt==='4'){maybe(x,40,26);x.state='verify';x.notes.push('نتحقّق من وجود البديل دون افتراض غيابه.')}
   else {
    const timing=ask('refer',x,{lock:true})[0]
    if(timing==='1'){maybe(x,36);x.state='verify';x.condition='referral';x.notes.push('يجب التأكّد أن الطلب احتاج قرارًا قبل عودة المسؤول. إذا أمكن الانتظار فلا ترشيح لهذا السبب.')}
    if(timing==='2'||timing==='3'){x.delay=true;take(x,36);x.notes.push(timing==='2'?'نراجع الانتظار قبل وصول الطلب إلى البديل. لا نثبت تأخّر القرار.':'نراجع الانتظار بعد وصول الطلب سواء تأخّر القرار أو بقي معلّقًا.')}
    if(timing==='4'){
      if(x.key==='pay')clarify(x,'لم يتجاوز الطلب مهلة القرار. ما زال موضع تأخّر السداد غير واضح.')
      else stop(x,'none','لم تتجاوز المعاملة مهلة القرار. هذه الواقعة لا تكفي لاقتراح الشراء.')
    }
    if(timing==='5'||timing==='6'){clarify(x,timing==='5'?'نحدّد المهلة وحالة القرار.':'نستوضح وقوع الإحالة وموعدها.')}
   }
 }
 try{
  const start=ask('start')[0]
  if(start==='general')wide()
  else{
    scopeStage='الموضوعات التي تشغلكم'
    const ids=ask('menu')
    scopeStage='تفاصيل الموضوع'
    processSelection(ids)
    result.canExpand=issues.some(viable)
    if(result.canExpand&&hist.find(h=>h.key==='menu').expand)wide()
  }
  const can=()=>issues.filter(viable)
  if(can().length||result.general&&!issues.length){
    scopeStage='طريقة العمل الحالية'
    const redundant=can().some(x=>x.growthKnown)
    // A decision passing through one person does not imply that the same
    // person performs the daily work. Ask only about the remaining dependency.
    const decisionsKnown=can().some(x=>x.key==='delegate'||x.answers.some(h=>h.key==='waitQ'&&h.answer.includes('7')))
    const taskKnown=can().some(x=>x.answers.some(h=>h.key==='continuityQ'&&h.answer.includes('3')||h.key==='risk'&&h.answer.includes('1')))
    const growthChoices=Q.growth.a.filter(([id])=>!redundant||id!=='4').map(pair=>{
      if(pair[0]!=='2'||!decisionsKnown&&!taskKnown)return pair
      if(decisionsKnown)return ['2',taskKnown?'يعتمد إنجاز مهام أخرى على شخص واحد.':'يعتمد إنجاز معظم المهام اليومية على شخص واحد.']
      return ['2','تعتمد معظم القرارات أو مهام أخرى على شخص واحد.']
    })
    const growth=ask('growth',null,{a:growthChoices})
    result.context=hist.at(-1).labels
    result.openContext=intersects(growth,'2','5','7')
    if(intersects(growth,'3','4')&&!redundant){
      const x=item('grew',Q.growth.a.find(o=>o[0]===(growth.includes('4')?'4':'3'))[1])
      x.axis=25;x.condition='growth';maybe(x,7);x.notes.push('نراجع الصعوبة التي ظهرت بعد النمو فقط. النمو وحده لا يحدّد بندًا.');x.state='verify';add(x)
      result.context=result.context.filter(label=>label!==x.tx)
    }
    // An unknown starting point is not a second issue once the visitor finds a topic.
    // A separately reported situation remains independent, even if its cause is unclear.
    const initial=issues.find(x=>x.key==='unknownState'&&x.state==='ask'&&(!x.scope||x.scope==='study'))
    if(initial&&can().some(x=>x!==initial))issues.splice(issues.indexOf(initial),1)
    const currentIssues=can().filter(x=>x.mode==='now')
    if(currentIssues.length){
     scopeStage='الأثر العام'
     const delayed=currentIssues.some(x=>x.delay)
     const cost=currentIssues.find(x=>x.key==='cost')
     const missed=currentIssues.some(x=>x.key==='miss')||hist.some(h=>h.key==='goals'&&intersects(h.answer,'2','3'))
     const effectChoices=Q.effects.a
       .filter(([id])=>!missed||id!=='target')
       .filter(([id])=>!cost||id!=='cost'&&!(cost.extraEffort&&id==='effort'))
       .map(o=>delayed&&o[0]==='delay'?['delay','تأخّر إنجاز عمل آخر أو تقديم خدمة أخرى.']:o)
     const note=currentIssues.length>1?'اختاروا ما لاحظتموه دون ربط كل أثر بموضوع بعينه. لا تحتاجون إلى تكرار ما ذكرتموه.':'إذا كان ما ذكرتموه هو كل ما حدث، اختاروا «لم نلاحظ أثرًا إضافيًا».'
     const eff=ask('effects',null,{a:effectChoices,note})
     for(const x of currentIssues.filter(x=>x.condition==='priority')){
       if(eff.includes('none'))stop(x,'none','حُسم ترتيب الأولويات ولم يظهر أثر إضافي.')
       else if(eff.includes('unknown')||currentIssues.length>1){
         clarify(x,'حُسم ترتيب الأولويات، ولم يتّضح إن بقي أثر لهذا التعارض.')
         alerts.push('لا ننسب الأثر العام إلى تعارض الأولويات بعد حسمه.')
       }
     }
     if(intersects(eff,'effort','team'))alerts.push('قد يكون عبء العمل جديرًا بالتحقّق. لا نضيف أداة أو سعرًا من أثر عام وحده.')
     if(intersects(eff,'quality','benefit','target'))alerts.push('الآثار إشارة للتحقّق فقط. لا ننسبها إلى مسألة بعينها.')
     // The referral answer can be the first evidence of delay.
     scopeStage='غياب صاحب القرار'
     for(const x of can().filter(x=>x.authorityAbsence))finishApproval(x,eff)
     scopeStage='توزيع المسؤوليات'
     const missing=can().some(x=>x.mode==='now'&&!x.rolesKnown)
     const clearRoles=result.strengths?.good.some(a=>a.id==='10')
     const hasRoles=clearRoles||can().some(x=>x.key==='ownership'&&x.answers.some(h=>h.key==='roleDetail'))
     const trigger=!hasRoles&&(can().some(x=>!x.rolesKnown&&(x.delay||x.extraEffort))||missing&&intersects(eff,'delay','effort'))
     if(hasRoles&&missing&&(delayed||intersects(eff,'delay','effort')))alerts.push('وُصفت المسؤوليات مباشرة. نتحقّق من الموقف المقصود دون افتراض أنه يفسّر التأخّر أو الجهد.')
     if(trigger){
       const a=ask('roles')
       if(intersects(a,'1','2','3','4','5')){
        const x=item('roleSignal','ملاحظات على توزيع المسؤوليات في العمل المتأخّر أو الإضافي.')
        x.axis=5;x.answers.push({key:'roles',answer:a,labels:hist.at(-1).labels})
        if(intersects(a,'1','2','3','5'))take(x,26)
        if(a.includes('4')){take(x,36);maybe(x,22)}
        if(intersects(a,'3','5'))maybe(x,11)
        if(intersects(a,'1','2'))maybe(x,30)
        x.notes.push('الملاحظة المباشرة توجّه المراجعة. تحقّق من علاقتها بالمسائل قبل فصلها أو احتسابها.');x.condition='linked';x.state='verify';add(x)
       }
     }
    }
  }
  result.done=true
 }catch(e){if(e!==pause)throw e}
 // A later answer can disclose a sensitive topic. Redact the presentation,
 // keeping the original step available only if the visitor goes back.
 if(result.safety.length&&hist.some(h=>h.text)){
    result.hiddenDescription=true
    for(const step of hist)delete step.text
    for(const issue of issues){delete issue.wording;for(const a of issue.answers||[])delete a.text}
 }
 // Build the displayed lists from the redacted history. Selecting a sensitive
 // subject later must also hide free text entered in the general review.
 const strengths=hist.find(h=>h.key==='strength')
 if(strengths&&!intersects(strengths.answer,'7','none')){
   result.positive=strengths.labels.map((label,i)=>strengths.answer[i]==='6'?strengths.text:label).filter(Boolean)
 }
 const effects=hist.find(h=>h.key==='effects')
 if(effects){
   const combined=effects.answer.includes('effort')&&effects.answer.includes('cost')
   const first=effects.answer.findIndex(id=>id==='effort'||id==='cost')
   result.effects=effects.answer.flatMap((id,i)=>{
     if(combined&&(id==='effort'||id==='cost'))return i===first?['زاد الجهد والتكلفة معًا.']:[]
     return [id==='other'&&effects.text?effects.text:effects.labels[i]]
   })
 }
 for(const x of issues){
    if(['none','out','later','ask'].includes(x.state)){x.main=[];x.verify=[]}
    x.main=uniq(x.main).filter(t=>!D.support.includes(t))
    x.verify=uniq(x.verify).filter(t=>!D.support.includes(t)&&!x.main.includes(t))
    if(x.state==='review'&&!x.main.length)x.state=x.verify.length?'verify':'ask'
    x.notes=uniq(x.notes);x.outside=uniq(x.outside)
 }
 result.alerts=uniq(alerts)
 result.unused=seq.length-pos
 result.stats={headings:hist.reduce((s,h)=>s+h.nav,0),questions:hist.length,options:hist.reduce((s,h)=>s+h.shown.length,0),all:hist.reduce((s,h)=>s+h.choices,0),deferred:issues.filter(x=>x.state==='later').length}
 return result
}
function submit(seq,answer,extra={}){
 const {next:q,safety}=read(seq)
 if(!q||(!extra.defer&&!valid(q,answer))||(extra.defer&&!q.defer))throw Error('إجابة غير متاحة في المسار')
 const seen=q.menu?uniq([...(extra.shown||[]),...q.a.filter(([id])=>['res','misc'].includes(I[id]?.cat)||!I[id]||!extra.shown&&answer.some(k=>I[k]?.cat===I[id]?.cat)).map(([id])=>id)]):[]
 const parked=q.parkable&&extra.parked?uniq(extra.parked):[]
 if(parked.length&&(parked.length>=answer.length||parked.some(k=>!answer.includes(k)||!I[topicFor(q.key,k)])))throw Error('اختاروا موضوعًا واحدًا على الأقل لمراجعته الآن.')
 const step={id:q.id,parked,text:'',answer:answer.slice(),defer:!!extra.defer,reuse:!!extra.reuse,shown:seen}
 if(q.key==='strength'||q.menu)step.expand=!!extra.expand
 if(extra.study){
   if(!q.parkable||read(seq.concat(step)).next?.key!=='intent')throw Error('لا يمكن تجاوز توضيح المطلوب هنا.')
   step.study=true
 }
 if(q.key==='strength'){
   const ids=D.strengthAreas.map(([id])=>id)
   step.skipped=uniq(extra.skipped||[])
   if(step.skipped.some(id=>!ids.includes(id)||answer.includes(id)))throw Error('الجانب المتجاوز لا يُحسب ضمن نقاط القوة.')
   if(answer.includes('7'))step.skipped=[]
 }
 if(extra.reuse&&(!q.previous||answer.join()!==q.previous.answer.join()))throw Error('لم تتطابق الإجابة مع الإجابة السابقة.')
 if(!extra.defer&&allowsText(q.key,answer,safety)){
   const text=extra.reuse?q.previous.text:extra.text
   step.text=String(text||'').trim().slice(0,140)
 }
 return seq.concat(step)
}
function decision(x,v={}){
 if(x.state==='later')return ['later','مؤجّل باختياركم. لم نقيّمه.']
 if(x.state==='out')return ['out',x.outside.join(' ')||'خارج خدمة التشخيص.']
 if(x.state==='none'||v.useful==='no'||x.condition==='referral'&&v.condition==='no')return ['none','لا تظهر حاجة إلى تشخيص مدفوع لهذه المسألة حاليًا.']
 if(v.fit==='out')return ['out','تقع المساعدة المطلوبة خارج نطاق التشخيص.']
 if(x.state==='ask'||v.fit==='ask')return ['ask','يمكن ترتيب لقاء استيضاح مجاني قصير إذا بقي المطلوب غير واضح.']
 if(v.ready==='no'||v.accept==='no'||v.effort==='no')return ['unavailable','خدمة الفحص المطلوبة غير متاحة حاليًا.']
 const tools=v.tools||[+v.tool]
 const ok=tools.length>0&&tools.every(id=>[...x.main,...x.verify].includes(+id))&&v.fit==='yes'&&v.ready==='yes'&&v.effort==='yes'&&v.useful==='yes'&&v.accept==='yes'
 const gated=x.condition||tools.some(id=>x.verify.includes(+id))||x.state==='verify'||x.partial
 if(gated&&v.condition==='no')return ['none','لم يتحقّق شرط الفحص. لا نوصي بشراء التشخيص لهذه المسألة.']
 if(ok&&(!gated||v.condition==='yes')){
   return ['price',(x.partial?'نوصي بتشخيص الجزء التنظيمي المفيد بمفرده. ':x.mode==='risk'?'نوصي بالتشخيص المبكّر لهذا الخطر. ':'نوصي بالتشخيص. ')+'يتابع فريق مُنجد معكم تحديد نطاق العمل والتكلفة قبل البدء.']
 }
 return ['review','الخطوة التالية هي أن يراجع فريق مُنجد ما يمكن فحصه ويقدّر العمل المطلوب.']
}
function checkFor(x){
 const topic=x.source||x.key
 const answered=(key,...options)=>x.answers.some(h=>h.key===key&&intersects(h.answer,...options))
 const part=id=>x.source?x.key===topic+'.'+id:answered(topic,id)
 if(x.scope==='maybe'||x.scope==='unknown')return 'هل يظل فهم طريقة العمل مفيدًا لكم إذا تولّت جهة أخرى التنفيذ أو الفحص المتخصّص؟'
 if(['unknownState','problemSignal'].includes(topic))
   return 'فكّروا في آخر مرة سار فيها العمل على غير المتوقع. ما الذي كنتم تنتظرونه وما الذي حدث؟'
 if(topic==='vol'){
   if(answered('volQ','9'))return 'لو راجعتم تجربة متطوّع من التسجيل إلى آخر مشاركة، فأيّ مرحلة تودّون فهمها أكثر؟'
   if(answered('volQ','schedule')&&answered('volQ','6'))return 'عند الدعوة للمشاركة مجدّدًا، متى يعرف المتطوّعون الموعد النهائي وهل تتاح لهم فرصة تأكيد العودة؟'
   if(answered('volQ','schedule'))return 'متى يصل إشعار تغيير الموعد، وهل يتيح للمتطوّعين تأكيد المشاركة أو الاعتذار؟'
   if(answered('volQ','7')&&x.mode==='risk')return 'كم متطوّعًا تحتاج كل فترة مقبلة وكم منهم أكّد المشاركة؟'
   if(answered('volQ','6')&&!answered('volQ','5'))return 'بعد إتمام الفرصة، كيف تصل الدعوة التالية للمتطوّعين وكيف تعرفون من يرغب في العودة؟'
 }
 if(topic==='reach'&&answered('reachQ','1')&&!answered('reachQ','2','3'))return 'كيف تعرفون أن خبر الخدمة وصل إلى الفئة التي تريدون خدمتها؟'
 if(topic==='buy'){
   if(answered('buyQ','1'))return 'متى ظهرت الحاجة إلى الشراء، وما الخطوة المتبقّية قبل إصدار الطلب؟'
   if(answered('buyQ','2'))return 'متى كان موعد التسليم، وما آخر تحديث وصلكم عن الطلب؟'
   if(answered('buyQ','3'))return 'ما الذي بقي لإتمام الاستلام بعد وصول المواد وفحصها؟'
   if(answered('buyQ','4'))return 'ما الذي وصل من الطلب، ومتى تحتاجون الجزء المتبقّي؟'
   if(answered('buyQ','8'))return 'متى علمتم بالإلغاء أو تعذّر التوريد، وما الذي احتجتم إليه بعدها؟'
   if(!answered('buyQ','6'))return 'في آخر طلب تأخّر، ما آخر خطوة تعرفون وقت حدوثها؟'
 }
 if(topic==='pay'&&answered('payStep','1'))return 'متى اكتمل طلب السداد، ومتى وصل إلى صاحب الموافقة مقارنة بموعد الاستحقاق؟'
 if(answered('resultFocus','margin'))return 'عند مقارنة فترتين، كيف تغيّر عدد الطلبات وما الخطوات التي تغيّرت مع زيادة المبيعات أو تراجعها؟'
 if(topic==='cost'){
   if(answered('costQ','material'))return 'عند تجهيز طلبين متشابهين، في أيّ خطوة تختلف كمية المواد المستخدمة؟'
   if(answered('costQ','rate'))return 'هل تغيّرت طريقة الشراء أو الكمية المستخدمة في كل طلب، أم تغيّرت الأسعار فقط؟'
   if(answered('costQ','volume'))return 'هل ارتفعت تكلفة الطلب الواحد أيضًا أم زاد الإجمالي مع عدد الطلبات؟'
 }
 if(topic==='onboard'&&answered('startQ','2','hardware')){
   if(!answered('startQ','hardware'))return 'متى طُلبت صلاحيات الدخول ومتى تمكّن الموظّف من استخدام النظام مقارنة بموعد أول مهمة؟'
   if(!answered('startQ','2'))return 'متى طُلب تجهيز الأدوات، ومتى تسلّمها الموظّف مقارنة بموعد أول مهمة؟'
   return 'متى توفّرت الأجهزة وصلاحيات الدخول، وأيّهما كان الموظّف ينتظره لبدء أول مهمة؟'
 }
 if(topic==='ownership'||topic==='roleSignal'){
   const key=topic==='ownership'?'roleDetail':'roles'
   if(answered(key,'5'))return 'عندما احتاج الفريق إلى قرار، أين كان يمكنه معرفة مَن يملك صلاحية اتّخاذه؟'
   if(answered(key,'1'))return 'عند بدء العمل، كيف يتأكّد الفريق من إسناد كل مهمة إلى شخص محدّد؟'
   if(answered(key,'2'))return 'كيف يعرف الفريق مَن يتولّى إنجاز المهمة ومَن يتابعها؟'
   if(answered(key,'3'))return 'في أيّ خطوة تنتقل المسؤولية، وكيف يتأكّد الطرفان من تسليم المهمة؟'
   if(answered(key,'4'))return 'كيف يعرف الزملاء أن أحدهم بدأ المهمة لتجنّب تكرار العمل؟'
 }
 if(topic==='skills'&&answered('skillsQ','3'))return 'ما الذي تغيّر في العمل بعد التعيين، ومتى أصبحت المهارة الجديدة مطلوبة؟'
 if(topic==='fund'&&answered('fundQ','5'))return 'أيّ الأنشطة تحتاج إلى قرار مبكر إذا تأخّر تجديد التمويل؟'
 if(topic==='approval'){
   if(answered('waitQ','1'))return 'أين يمكن لصاحب الطلب معرفة مَن يملك صلاحية اعتماده؟'
   if(answered('refer','2'))return 'أين انتظر الطلب قبل الإحالة إلى البديل، ومن كان يتابع وصوله؟'
   if(answered('refer','3'))return 'بعد وصول الطلب إلى البديل، في أيّ خطوة استمر الانتظار حتى انقضت المهلة؟'
   if(answered('refer','1'))return 'هل كان الطلب يحتاج إلى قرار قبل عودة المسؤول؟'
   if(answered('waitQ','2'))return 'كيف ينتقل الطلب إلى مَن يملك صلاحية الاعتماد عند غياب المسؤول؟'
 }
 if(topic==='info'&&!answered('infoQ','4')){
   if(answered('infoQ','5'))return 'هل استُخدم التعريف والفترة والمصدر نفسه عند حساب الرقم في التقريرين؟'
   return 'ما المعلومة المطلوبة، وأين يتوقع الفريق أن يجدها عند الحاجة؟'
 }
 if(topic==='continuity'){
   if(answered('continuityQ','1','3','4'))return 'عند غياب مَن يتولّى المهمة، هل يستطيع شخص آخر إتمامها في الوقت المطلوب؟'
   if(answered('continuityQ','2'))return D.checks.handoff
   if(answered('continuityQ','5'))return 'إذا توقّف النظام، فما الخطوة التي يحتاج الفريق إلى طريقة بديلة لإنجازها؟'
   if(answered('continuityQ','6'))return 'إذا تعذّر التوريد، فما العمل الذي سيتأثّر أولًا ومتى؟'
 }
 if(topic==='set_time'){
   if(part('schedule')||part('balance'))return 'متى يعرف الفريق جدول العمل ومتى يصله إشعار بأيّ تغيير؟'
   if(part('uneven'))return 'ما المهام المتراكمة، وكيف يتوزّع وقت تنفيذها بين أفراد الفريق؟'
   if(part('tired'))return 'كيف تتوزّع فترات العمل والراحة خلال يوم معتاد؟'
   if(answered('timeReason','colleague','wait'))return 'ما الخطوة التي تنتظرونها، ومتى يستطيع الفريق استئناف العمل؟'
 }
 if(topic==='set_trust'){
   if(part('fair'))return 'هل يعرف الفريق القاعدة التي تُطبّق على المواقف المتشابهة وكيف تُشرح الاستثناءات؟'
   if(part('drive'))return 'في أيّ أنواع العمل أو الأوقات يلاحظ الفريق تغيّر الحماس؟'
   if(part('late'))return 'عند ملاحظة مشكلة، كم خطوة تمرّ بها قبل أن تصل إلى الجهة المعنيّة؟'
 }
 if(topic==='set_safe'&&part('prep'))return 'هل يعرف كل دور ما هو مطلوب منه في خطة الطوارئ المعتمدة؟'
 if(topic==='set_safe'&&part('follow'))return 'ما الخطوة التي يصعب على الفريق تطبيقها ضمن إجراءات السلامة المعتمدة؟'
 if(topic==='set_change'){
   if(part('measure'))return D.checks.measure
   if(part('stuck'))return 'أيّ خطوة اختلفت بين الطريقة القديمة والجديدة، وماذا يحدث عند تنفيذها الآن؟'
   if(part('grow'))return D.checks.grew
   if(part('expand'))return 'ما الذي يعمل جيدًا اليوم وتريدون الحفاظ عليه عند التوسّع؟'
   if(part('plan'))return 'ما الذي سيحتاجه الفريق قبل أن يجرّب الطريقة الجديدة لأول مرة؟'
 }
 if(topic==='retentionRisk'&&answered('retentionQ','2'))return 'ما الذي تعرفونه من ملاحظات الفريق عن ظروف البقاء، وما الذي ما زال غير واضح؟'
 if(topic==='risk'&&answered('risk','1','2'))return D.checks.continuity
 if(topic==='risk'&&answered('risk','3'))return D.checks.capacity
 if(topic==='risk'&&answered('risk','4'))return D.checks.external
 if(topic==='extra'&&answered('otherKind','1'))return 'في آخر مرة واجهتم فيها هذه الصعوبة، ما الذي توقّعتم حدوثه وما الذي حدث فعلًا؟'
 if(topic==='extra'&&answered('otherKind','2'))return D.checks.risk
 if(topic==='extra'&&answered('otherKind','3'))return 'ما التغيير الذي تودّون رؤيته وكيف ستعرفون أن العمل تحسّن؟'
 return D.checks[topic]
}
function describe(x){
 let facts=[]
 const skip=['scope']
 if(x.wording)facts.push(x.wording)
 for(const h of x.answers){
   if(skip.includes(h.key))continue
   if(h.text&&h.text!==x.wording)facts.push(h.text)
   const def=Q[h.key]
   const isDetail=['roles','roleDetail','volQ','skillsQ','resultFocus','metricFocus','startQ','hiringQ','keepQ','set_time','set_trust','set_safe','set_change','systemQ','trustQ','infoQ','continuityQ','handoffQ','reportQ','complaintQ','timeReason','reachQ','direction','fairArea','gapQ','resourcesQ','demandQ','monthly','rollout','risk'].includes(h.key)
   let labels=h.labels.filter(t=>t!==x.tx)
   if(h.text){const ids=[...(otherOptions[h.key]||[])];if(h.key==='effects')ids.push('other');if(h.key==='otherKind')ids.push('1','2','3','4');labels=h.labels.filter((t,i)=>t!==x.tx&&!ids.includes(h.answer[i]))}
   if(!labels.length)continue
   if(h.key==='payQ'){
    facts.push(({'1':'كان المبلغ كاملًا متاحًا عند حلول الموعد في كل مرّة.','2':'لم يتوفّر المبلغ كاملًا عند حلول الموعد في أيّ مرّة.','3':'توفّر المبلغ كاملًا في بعض المواعيد فقط.','4':'لا نعرف هل توفّر المبلغ عند حلول الموعد.'})[h.answer[0]])
   }else if(h.key==='privacyQ'){
    facts.push(({'1':'نريد الوقاية من فقدان المعلومات أو كشفها.','2':'وقعت حادثة تتعلّق بالمعلومات أو نشتبه في وقوعها.','3':'لم نحدّد بعد طبيعة القلق بشأن المعلومات.'})[h.answer[0]])
   }else if(h.key==='approver'&&h.answer[0]==='1')facts.push('كان هناك بديل مخوّل يستطيع اعتماد الطلب في الوقت المطلوب.')
   else if(h.key==='complaintQ'||h.key==='handoffQ')facts.push(...labels)
   else if(h.key==='waitQ'&&h.answer[0]==='1')facts.push('لم نعرف من يملك صلاحية الموافقة.')
   else if(['payStep','buyQ','facilityQ','updatesQ','skillsQ','priorityQ','resultFocus','direction','metricFocus','demandQ','fairArea','externalQ','resourcesQ','retentionQ','measureGoal','evidence','whereIdea','fitQ','partnerQ','absenceQ','fatigue','safetyMix','implementMix','refer'].includes(h.key)||(!isDetail&&labels[0]?.startsWith('لا أستطيع')))facts.push((D.heads[h.key]||def.t)+' · '+labels.join(' '))
   else facts.push(...labels)
 }
 const concise=['roleSignal','ownership','info','tech','track','board','hire','keep','onboard','confidence','set_time','set_trust','set_safe','set_change','continuity','approval','privacy','vol','pay','complain','reach','report','performance'].includes(x.key)
 const label=concise&&facts.length&&x.tx===I[x.key]?.tx&&x.key!=='pay'?D.heads[I[x.key].q]||x.tx:x.tx
 return {label,facts:uniq(facts.filter(Boolean))}
}
function summary(m,team={}){
 const status={},listed=[],checks=new Set()
 for(const x of m.issues){
  const [key,body]=decision(x,team[x.key]||{})
  const {label,facts}=describe(x)
  let message=body
  if(key==='out')message='هذا الجزء خارج نطاق التشخيص. يمكن الاستعانة بجهة متخصّصة عند الحاجة.'
  const statusKey=key==='price'?key+body:key
  if(!status[statusKey])status[statusKey]={key,body:message,subjects:[]}
  const row={key:x.key,label,facts,partial:x.partial,external:uniq(x.outside),state:key,internal:x.state}
  if(key==='review'||key==='ask'){
    const check=checkFor(x)
    if(check&&!checks.has(check)){row.check=check;checks.add(check)}
  }
  status[statusKey].subjects.push(row)
  listed.push(row)
 }
 const group=Object.values(status)
 const notes=(m.goals||[]).map(y=>y.title+' · '+y.label)
 const growthNo=Q.growth.a.find(o=>o[0]==='6')?.[1],growthUnknown=Q.growth.a.find(o=>o[0]==='7')?.[1]
 if(m.context.length&&!m.context.includes(growthNo))notes.push(...m.context.map(v=>v===growthUnknown?'لم نتمكّن من وصف طريقة العمل الحالية.':v))
 const partial=m.strengths?.unknown.length>0
 const intro=group.length?'':m.strengths?.improve.length?
   'الجوانب التي تركتموها دون علامة فرص للتحسين. يمكنكم اختيار أيّ منها لمراجعة تفاصيله.':m.unknownGoals||partial?
   'المعلومات المتاحة لا تكفي للحكم على كل الجوانب. يمكنكم العودة إلى هذه الأسئلة عند توفّر معلومات إضافية.':m.goalObservation||m.openContext?
   'لم تختاروا موضوعًا لمراجعته. تظهر ملاحظاتكم أدناه، ويمكنكم تعديل اختياراتكم إذا أردتم التوسّع في أحدها.':
   'بناءً على إجاباتكم، لم تظهر مؤشرات واضحة تستدعي إجراء تشخيص أعمق في الوقت الحالي. يمكنكم إعادة التقييم مستقبلًا عند حدوث تغيّرات في منظمتكم.'
 return {group,listed,intro,strengths:m.strengths,positive:m.positive,context:uniq(notes),effects:m.effects,safety:m.safety.map(s=>D.safeguards[s])}
}
return {read,valid,toggle,submit,decision,describe,summary,allowsText,detailGuard,findTopics,strengthProfile}
})();
globalThis.MunjidFlow=Flow;
})();
