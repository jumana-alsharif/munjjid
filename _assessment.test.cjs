// Run with node --test. All responses are synthetic and stay in this process.
const test = require('node:test')
const assert = require('node:assert/strict')
require('./assessment-data.js')
require('./assessment-flow.js')
require('./assessment-results.js')
const results=globalThis.MunjidResults
const flow = globalThis.MunjidFlow
const data = globalThis.ASSESSMENT_DATA

// Each step states what a visitor expects to see before making a choice.
function visit(...steps) {
  let history = []
  for (const [key, value, options] of steps) {
    const { next } = flow.read(history)
    assert.equal(next?.id, key, 'Expected ' + key + ', got ' + (next?.id || 'summary'))
    const answer = Array.isArray(value) ? value : [value]
    history = flow.submit(history, answer, options)
  }
  const model = flow.read(history)
  assert.equal(model.unused, 0)
  return { history, model, next: model.next, summary: flow.summary(model) }
}

const focus = (...ids) => [['start', 'focus'], ['menu', ids]]
const study = ['intent', 'study']
const withOverview = (...ids) => [['start','focus'],['menu',ids,{expand:true}]]
const finish = [['growth', '6']]
const noEffects = ['effects', 'none']

test('حماية الوصف تبدأ قبل أول سؤال مهما كان ترتيب اختيار الموضوع الحساس', () => {
  for (const [id,flag] of [['privacy','protect'], ['compliance','sensitive'], ['set_safe','safe']]) {
    for (const ids of [['extra',id],[id,'extra']]) {
      const { model } = visit(...focus(...ids))
      assert.ok(model.safety.includes(flag), ids.join(','))
    }
    const { history, model, summary } = visit(...focus('extra',id), study,
      ['extra/otherKind', '1', {text:'نص تجريبي خاص'}])
    assert.equal(history.at(-1).text, '')
    assert.ok(!JSON.stringify([model,summary]).includes('نص تجريبي خاص'))
  }
})

// Exercise the same delegated actions as the public page. Layout runs separately in WebKit.
function page() {
  const handlers = {}
  const app = {innerHTML:''}
  const resultList={set innerHTML(html){
    app.innerHTML=app.innerHTML.replace(/(<div id="topic-results">)[\s\S]*?(<!-- end-topic-results -->)/,(_,open,end)=>open+html+end)
  }}
  const document = {
    querySelector:()=>null,
    getElementById: id => id === 'app' ? app : id==='topic-results'?resultList:null,
    addEventListener: (name, handle) => { handlers[name] = handle }
  }
  const context = { ASSESSMENT_DATA: data, MunjidFlow: flow, MunjidResults:results, document, requestAnimationFrame() {} }
  const code = require('node:fs').readFileSync(require.resolve('./assessment-ui.js'), 'utf8')
  require('node:vm').runInNewContext(code, context)
  function click(action, id) {
    if(['remove-topic','toggle-park'].includes(action)&&app.innerHTML.includes('id="picked-topics" hidden'))click('review-selection')
    assert.ok(app.innerHTML.includes('data-action="'+action+'"'+(id!=null?' data-id="'+id+'"':'')), action+' '+(id||''))
    handlers.click({target:{closest:()=>({dataset:{action,id}})},preventDefault(){}})
  }
  const choose = id => click('toggle-opt',id)
  const axis = id => click('toggle-axis',id)
  function answer(...ids) {
    if(app.innerHTML.includes('data-action="toggle-axis"')&&ids.some(id=>data.inventory[id]?.cat!=='misc')){
      const cats=[...new Set(ids.map(id=>data.inventory[id].cat).filter(cat=>cat!=='misc'))]
      ids.filter(id=>data.inventory[id].cat==='misc').forEach(choose)
      cats.forEach(axis)
      click('submit')
      for(const cat of cats)answer(...ids.filter(id=>data.inventory[id].cat===cat))
      return
    }
    ids.forEach(choose)
    assert.ok(!app.innerHTML.includes('data-action="submit" disabled'))
    click('submit')
  }
  function type(value) {
    assert.ok(app.innerHTML.includes('id="extra-text"'))
    handlers.input({target:{id:'extra-text', value}})
  }
  function search(value){
    assert.ok(app.innerHTML.includes('id="topic-search"'))
    handlers.input({target:{id:'topic-search', value}})
  }
  return { get html(){return app.innerHTML}, click, axis, choose, answer, type, search }
}

test('يمكن إلغاء التأجيل عندما يبقى موضوع واحد بعد إزالة الاختيار الآخر', () => {
  for (const start of ['focus','general']) {
    const p = page()
    p.answer(start)
    if (start === 'general') {p.answer('1');p.answer('1');p.answer('7');p.answer('6');p.click('expand-summary')}
    p.axis('res');p.answer()
    p.choose('miss');p.choose('decline');p.click('toggle-park','miss')
    p.choose('decline')
    p.click('toggle-park','miss')
    p.answer()
    assert.ok(p.html.includes(data.qs.intent.t))
  }
})

test('الرجوع بعد التأجيل يعيد المسودة دون إدخالها في التقييم أو الخلاصة', () => {
  const p = page()
  p.answer('focus');p.answer('extra','miss');p.answer('study')
  p.choose('1');p.type('وصف <مؤجل>');p.click('defer')
  assert.ok(p.html.includes(data.qs.resultFocus.t))
  p.click('back')
  assert.ok(p.html.includes('data-id="1" aria-pressed="true"'))
  assert.ok(p.html.includes('وصف &lt;مؤجل&gt;'))
  p.click('defer');p.answer('2');p.answer('6');p.answer('none')
  assert.ok(p.html.includes('مؤجّل باختياركم'))
  assert.ok(!p.html.includes('وصف &lt;مؤجل&gt;'))
})

test('لا يعرض الموضوع المؤجل وصفًا سابقًا عند تأجيل سؤال متابع له', () => {
  const {summary} = visit(...focus('extra','miss'), study,
    ['extra/otherKind','2',{text:'وصف الخطر'}],['extra/risk',[],{defer:true}],
    ['miss/resultFocus','2'],...finish,noEffects)
  const later = summary.listed.find(x=>x.state==='later')
  assert.deepEqual(later.facts,[])
})

test('إذا ظهر موضوع حساس لاحقًا يُحجب الوصف عن الخلاصة وتظل العودة ممكنة', () => {
  const steps = [...focus('extra','info'),study,['extra/otherKind','1',{text:'وصف شخصي'}]]
  const first = visit(...steps)
  assert.ok(JSON.stringify(first.summary).includes('وصف شخصي'))
  const {model, summary, history} = visit(...steps,['info/infoQ','7'])
  assert.ok(model.safety.includes('protect'))
  assert.ok(!JSON.stringify([model.hist,summary]).includes('وصف شخصي'))
  assert.deepEqual(flow.read(history.slice(0,-1)).hist, first.model.hist)
})

test('الفحص الفني أو التنفيذ يبقى خارج التشخيص عند التردد في فائدة الجزء التنظيمي', () => {
  for (const [topic,org,external,mix] of [
    ['set_safe','follow','inspect','safetyMix'],
    ['set_change','plan','implement','implementMix']
  ]) {
    const entry = [...focus(topic),[topic+'/'+topic,[org,external]]]
    const {summary} = visit(...entry,[topic+'/'+mix,'unknown'],...finish)
    assert.equal(summary.listed.find(x=>x.key===topic+'.'+external)?.state,'out')
    assert.equal(summary.listed.find(x=>x.key===topic+'.'+org)?.state,'ask')
    const accepted = visit(...entry,[topic+'/'+mix,'org'])
    assert.equal(accepted.summary.listed.find(x=>x.state==='review')?.partial,false)
    const onlyExternal = visit(...entry,[topic+'/'+mix,'special'])
    assert.ok(onlyExternal.model.done && onlyExternal.summary.listed.every(x=>x.state==='out'))
  }
})

const absentApprover = [...focus('approval'), study, ['approval/waitQ','2'], ...finish]
test('يُفحص توزيع المسؤوليات مرة عند تأخّر الإحالة أو تجاوز المهلة فقط', () => {
  for (const choice of ['1','2','3','4','5','6']) {
    const steps = [...absentApprover,noEffects,['approval/approver','1'],['approval/refer',choice]]
    if (['2','3'].includes(choice)) steps.push(['roles','6'])
    const {model} = visit(...steps)
    assert.ok(model.done)
    assert.equal(model.hist.filter(h=>h.key==='effects').length,1)
  }
  for (const effect of ['cost','unknown','quality','effort','delay',['cost','effort'],['effort','cost']]) {
    const {next} = visit(...absentApprover,['effects',effect])
    assert.equal(next?.key, [effect].flat().some(id=>['effort','delay'].includes(id))?'roles':undefined)
  }
})

test('حسم الأولويات مع مشكلة أخرى لا ينسب للأولويات أثرًا عامًا أو فحصًا مستقلًا', () => {
  for (const effect of ['none','unknown','quality']) {
    const {model,summary} = visit(...focus('priority','delivery'),study,['priority/priorityQ','1'],
      ...finish,['effects',effect],['roles','6'])
    assert.equal(summary.listed.find(x=>x.key==='priority').state,effect==='none'?'none':'ask')
    assert.equal(summary.listed.find(x=>x.key==='delivery').state,'review')
    assert.deepEqual(model.issues.find(x=>x.key==='priority').verify,[])
  }
  const single = visit(...focus('priority'),study,['priority/priorityQ','4'],...finish,['effects','quality'])
  assert.equal(single.summary.listed[0].state,'review')
})

test('عدم معرفة التفاصيل لا يلغي وقوع صعوبة حالية ولا يحوّل الخطر إلى واقعة', () => {
  for (const [key,choice,followup] of [
    ['set_time','short','timeReason'],['set_change','stuck','rollout'],['set_trust','fair','fairArea']
  ]) {
    const lead = key==='set_change'?focus(key):[...focus(key),study]
    const {next} = visit(...lead,[key+'/'+key,choice],[key+'/'+followup,'unknown'],...finish)
    assert.equal(next?.key,'effects',choice)
    const combination = visit(...lead,[key+'/'+key,[choice,{set_change:'plan',set_trust:'speak',set_time:'timeOther'}[key]]],
      [key+'/'+followup,'unknown'],...finish)
    assert.equal(combination.next?.key,'effects')
  }
  assert.ok(visit(...focus('set_change'),['set_change/set_change','plan'],...finish).model.done)
  assert.ok(visit(...focus('risk'),study,['risk/risk','3'],...finish).model.done)
})

test('عدم تجاوز مهلة الموافقة لا ينفي تأخر السداد المصرح به', () => {
  const pay = [...focus('pay'),['pay/scope','study'],['pay/payQ','1'],['pay/payStep','1'],['pay/waitQ','2']]
  const {model,summary} = visit(...pay,...finish,noEffects,['pay/approver','1'],['pay/refer','4'],['roles','6'])
  assert.equal(summary.listed[0].state,'ask')
  assert.deepEqual(model.issues[0].main,[])
})

test('لا يمكن تأجيل آخر موضوع بعد التأجيل من داخل الأسئلة', () => {
  const {next,history} = visit(...focus('miss','decline'),study,['miss/resultFocus',[],{defer:true}])
  assert.equal(next.id,'decline/resultFocus')
  assert.equal(next.defer,false)
  assert.throws(()=>flow.submit(history,[],{defer:true}))
  const kept = visit(...focus('miss','decline'),study,['miss/resultFocus','3'])
  assert.equal(kept.next.defer,true)
})

test('لمن يصعب عليه تحديد المشكلة تأجيل موقف مع الاحتفاظ باسمه وعدم احتساب أثره', () => {
  const {model,summary} = visit(...focus('uncertain'),
    ['unclear',['shortSign','risk'],{parked:['shortSign']}],study,['risk/risk','2'],...finish)
  assert.equal(model.done,true)
  assert.equal(summary.listed.find(x=>x.key==='workCrowd')?.state,'later')
  assert.ok(!model.hist.some(h=>h.key==='effects'))
  const ui=page()
  ui.answer('focus');ui.answer('uncertain');ui.choose('missing');ui.choose('delivery')
  ui.click('toggle-park','missing');ui.answer()
  ui.click('back')
  assert.ok(ui.html.includes('class="park-chip parked"'))
  ui.answer();ui.answer('study');ui.answer('6');ui.answer('none');ui.answer('6')
  assert.ok(ui.html.includes('مؤجّل باختياركم'))
  assert.ok(!ui.html.includes('missing'))
})

test('السؤال التفصيلي يستبعد موضوعًا مستقلًا سبق اختياره أو تأجيله دون إسقاط الإجابة الأخرى', () => {
  for (const [parent,topic,detail,duplicate] of [
    ['info','track','infoQ','6'],['info','privacy','infoQ','7'],['keep','retentionRisk','keepQ','5']
  ]) {
    const steps=[['start','focus'],['menu',[parent,topic],{parked:[topic]}],study]
    const prompt=visit(...steps).next
    assert.ok(!prompt.a.some(([v])=>v===duplicate),topic)
    assert.match(prompt.note,/مؤجّل/)
    const path=visit(...steps,[parent+'/'+detail,'1'],...finish,noEffects)
    assert.equal(path.model.done,true)
    assert.deepEqual(path.summary.listed.map(x=>[x.key,x.state]),[[parent,'review'],[topic,'later']])
    const both=visit(...focus(parent,topic),study)
    assert.ok(!both.next.a.some(([v])=>v===duplicate),topic)
  }
})

test('تُفصل حماية المعلومات ومتابعة الطلب عن مشكلة الملف ولا تمحوها إجابة غير معروفة', () => {
  const {model,summary} = visit(...focus('info'),study,['info/infoQ',['1','6','7']],
    ['track/handoffQ','5'],['privacy/privacyQ','1'],...finish,noEffects)
  assert.ok(model.done)
  assert.deepEqual(summary.listed.map(x=>[x.key,x.state]),[['info','review'],['track','ask'],['privacy','review']])
  assert.deepEqual(summary.listed[0].facts,['لا نجد المعلومة التي نحتاجها.'])
  assert.equal(model.hist.find(h=>h.key==='infoQ').labels.length,3)
  assert.ok(model.safety.includes('protect'))
})

test('الخوف من المغادرة يمر بسؤال الغرض ولا ينتج توقعًا عن موظف', () => {
  const question = ['retentionRisk/retentionQ','3']
  const {model,summary} = visit(...focus('keep'),study,['keep/keepQ',['1','5']],question,...finish,noEffects)
  assert.ok(model.done)
  assert.deepEqual(summary.listed.map(x=>x.state),['review','out'])
  assert.equal(visit(...focus('keep'),study,['keep/keepQ','5'],question).model.done,true)
})

test('يمكن اعتماد إجابة سابقة بوضوح أو اختيار إجابة أخرى دون تغيير الأولى', () => {
  const steps = [...focus('miss','decline'),study,['miss/resultFocus',['1','3']]]
  const {next} = visit(...steps)
  assert.deepEqual(next.previous.answer,['1','3'])
  const reuse = visit(...steps,['decline/resultFocus',next.previous.answer,{reuse:true}])
  assert.equal(reuse.model.hist.at(-1).reused,true)
  const different = visit(...steps,['decline/resultFocus','4'])
  assert.equal(different.model.hist.at(-1).reused,false)
  assert.deepEqual(different.model.hist.at(-2).answer,['1','3'])
})

test('تُعرض تسعة محاور مختصرة دون إظهار موضوعاتها أو تجميعها في صفحة طويلة', () => {
  const p=page()
  p.answer('focus')
  for(const [id,,example] of data.cats){
    assert.ok(p.html.includes(example),id)
    assert.ok(p.html.includes('data-action="toggle-axis" data-id="'+id+'"'))
  }
  assert.doesNotMatch(p.html,/menu-group|data-id="miss"|data-id="approval"/)
  p.axis('res');p.axis('flow');p.answer()
  assert.ok(p.html.includes('المحور ١ من ٢'))
  assert.equal((p.html.match(/data-action="toggle-opt"/g)||[]).length,4)
  assert.doesNotMatch(p.html,/data-id="approval"/)
  p.answer('miss')
  assert.match(p.html,/المحور ٢ من ٢/)
  assert.doesNotMatch(p.html,/data-action="toggle-opt" data-id="miss"/)
  p.choose('approval');p.click('back')
  assert.match(p.html,/data-id="miss" aria-pressed="true"/)
  p.answer()
  assert.match(p.html,/data-id="approval" aria-pressed="true"/)
  p.answer()
  assert.match(p.html,/نوع المساعدة/)
})

test('التراجع عن جواب منفرد يعيد الاختيارات المتعددة وتأجيلها', () => {
  const p=page()
  p.answer('focus');p.axis('res');p.answer();p.choose('miss');p.choose('decline');p.click('toggle-park','decline');p.click('back')
  p.choose('uncertain')
  assert.ok(!p.html.includes('class="park-chip parked"'))
  p.click('undo-choice')
  assert.ok(p.html.includes('class="park-chip parked"'))
  p.answer();p.answer();p.answer('study')
  assert.ok(p.html.includes('لم نحقّق النتائج'))
})

test('السؤال العام عن الأثر لا يطلب تكرار تأخر معلوم أو نسب أثر إلى موضوع بعينه', () => {
  const issue=visit(...focus('lateTask','decisions'),study,...finish)
  assert.equal(issue.next.key,'effects')
  assert.match(issue.next.a.find(([v])=>v==='delay')[1],/عمل آخر/)
  assert.match(issue.next.note,/ربط كل أثر بموضوع/)
  const costOnly=visit(...focus('decisions'),study,...finish,['effects','cost'])
  assert.equal(costOnly.model.done,true)
  assert.deepEqual(costOnly.summary.effects,['زادت التكلفة.'])
  assert.ok(visit(...focus('decisions'),study,...finish).next.a.some(([v])=>v==='delay'))
})

test('في موضوع واحد لا تتحدث الخيارات عن موضوعات أخرى، ويقتصر الاستيضاح على جدوى المراجعة', () => {
  const single=visit(...focus('decisions'))
  assert.ok(!single.next.a.some(([,text])=>text.includes('من موضوع إلى آخر')))
  const combined=visit(...focus('decisions'),['intent','mixed'])
  assert.equal(combined.next.key,'scope')
  assert.match(combined.next.t,/هل تفيدكم/)
  assert.deepEqual(combined.next.a.map(([key])=>key),['partial','external','maybe'])
  const multiple=visit(...focus('decisions','priority'),['intent','mixed'])
  assert.equal(multiple.next.a.length,5)
})

test('تظهر للزائر خلاصة الملاحظات والأثر والخطوة التالية فقط دون أسماء أدوات أو تسعير', () => {
  const p=page()
  p.answer('focus');p.answer('approval','delivery');p.answer('study');p.answer('2')
  p.answer('6');p.answer('quality');p.answer('6')
  assert.ok(p.html.includes('خلاصة إجاباتكم'))
  for(const label of Object.values(data.labels)) assert.ok(!p.html.includes(label),label)
  assert.ok(p.html.includes('الخطوة التالية'))
  assert.ok(p.html.includes('تراجعت جودة العمل'))
  assert.doesNotMatch(p.html,/عرض سعر|أُرسلت إجاباتكم|يستحق تشخيصًا أعمق/)
})

test('الخلاصة تذكر نوع المساعدة الخارجية أو سبب الخروج، دون دعوة إلى لقاء أو شراء', () => {
  for (const [topic,steps,detail] of [
    ['measure',['study','2'],'متابعة التحسّن بعد التطبيق'],
    ['tech',['external'],'إصلاح النظام'],
    ['cash',['external'],'تقييم السيولة'],
    ['set_safe',['inspect'],'فحص السلامة'],
    ['retentionRisk',['study','3'],'لا نتوقّع استقالة']
  ]) {
    const p=page()
    for (const a of ['focus',topic,...steps]) p.answer(a)
    assert.ok(p.html.includes(detail),topic)
    assert.ok(!p.html.includes('هل ترغبون أن نراجع الخلاصة معكم؟'),topic)
    assert.doesNotMatch(p.html,/لقاء استيضاح|شراء الخدمة|عرض سعر/)
  }
})

test('عند عدم تحقيق الأهداف لا تعرض المراجعة طمأنة مطلقة ولا تضيف فحصًا لم يُطلب', () => {
  const p=page()
  for(const v of ['general','3','1','7','6'])p.answer(v)
  assert.ok(p.html.includes('لم نحقّقها.'))
  assert.match(p.html,/المعلومات|لم يُقيّم|لم تقيّموا/)
  assert.ok(!p.html.includes('لم تظهر مؤشرات واضحة'))
  const {summary}=visit(['start','general'],['goals','2'],['goalCheck','2'],['strength','7',{expand:true}],
    ['generalMenu','protectTrust'],study,['growth','6'])
  assert.deepEqual(summary.listed.map(x=>x.key),['protectTrust'])
  const clear=page()
  for(const v of ['general','1','1'])clear.answer(v)
  clear.click('all-strengths');clear.answer();clear.answer('6')
  assert.ok(clear.html.includes('لم تظهر مؤشرات واضحة تستدعي إجراء تشخيص أعمق'))
})

test('يمكن تعديل إجابة من الخلاصة أو إلغاء التعديل، ولا تبقى نتيجة المسار السابق', () => {
  const p=page()
  for(const v of ['focus','approval','study','2','6','none','1','4'])p.answer(v)
  const original=p.html
  assert.ok(original.includes('لا تظهر حاجة الآن'))
  p.click('edit-answer','3')
  assert.ok(p.html.includes('data-id="2" aria-pressed="true"'))
  p.choose('4');p.click('cancel-edit')
  assert.equal(p.html,original)
  p.click('edit-answer','3');p.answer()
  assert.equal(p.html,original)
  p.click('edit-answer','3');p.answer('4')
  assert.ok(p.html.includes(data.qs.effects.t))
  for(const v of ['none','6'])p.answer(v)
  assert.ok(p.html.includes('خلاصة إجاباتكم'))
  assert.ok(!p.html.includes('كان صاحب القرار غائبًا'))
  assert.ok(!p.html.includes('أُحيل في الوقت المناسب'))
})

test('تظهر الملاحظات ثم الأثر العام ثم خطوة واحدة حتى عند تعدّد الموضوعات', () => {
  const p=page()
  for(const step of ['focus',['delivery','ownership'],'study','5','6','quality'])p.answer(...[step].flat())
  const summary=p.html.split('class="answers-review"')[0]
  const impact=summary.indexOf('تراجعت جودة العمل')
  assert.ok(impact>summary.indexOf('من يملك صلاحية اتخاذ القرار'))
  assert.ok(summary.indexOf('الخطوة التالية')>impact)
  assert.equal(summary.split('الخطوة التالية').length-1,1)
})

test('متابعة من القائمة مباشرة أو مراجعة ما تم اختياره وتأجيله دون تكرار زر المتابعة', () => {
  const p=page()
  p.answer('focus')
  p.axis('res');p.answer();p.choose('miss');p.choose('decline');p.choose('measure')
  p.click('toggle-park','measure')
  assert.ok(p.html.includes('data-action="review-selection"'))
  assert.ok(p.html.includes('للمراجعة الآن ٢'))
  assert.equal(p.html.split('data-action="submit"').length-1,1)
  p.answer()
  assert.ok(!p.html.includes('data-action="review-selection"'))
})

test('يمكن الرجوع من سؤال قيد التعديل ثم إلغاء التعديل والعودة إلى الخلاصة نفسها', () => {
  const p=page()
  for(const v of ['focus','miss','study','1','6','none'])p.answer(v)
  const original=p.html
  p.click('edit-answer','2')
  assert.ok(p.html.includes(data.qs.intent.t))
  assert.ok(p.html.includes('data-action="back"'))
  p.click('back')
  assert.match(p.html,/نتائج العمل/)
  p.click('back')
  assert.ok(p.html.includes(data.qs.menu.t))
  assert.ok(p.html.includes('data-action="cancel-edit"'))
  p.click('cancel-edit')
  assert.equal(p.html,original)
})

test('يمكن تعديل إجابة موضوع مؤجّل من الخلاصة ثم إلغاء التعديل', () => {
  const p=page()
  p.answer('focus')
  p.answer('extra','miss')
  p.answer('study')
  p.answer('2')
  p.click('defer')
  for(const v of ['1','6','none'])p.answer(v)
  const original=p.html
  assert.ok(original.includes('أجّلتم هذا الموضوع'))
  p.click('edit-answer','4')
  assert.ok(p.html.includes(data.qs.risk.t))
  p.click('cancel-edit')
  assert.equal(p.html,original)
})

test('الخيارات التي تعني «أمرًا آخر» تفتح وصفًا قصيرًا يظهر في الخلاصة', () => {
  const p=page()
  p.answer('focus');p.answer('approval');p.answer('study');p.choose('5')
  assert.ok(p.html.includes('id="extra-text"'))
  assert.ok(p.html.includes('وضّحوا باختصار ما تقصدونه (اختياري)'))
  p.type('ننتظر توقيع المدير')
  p.click('submit')
  for(const v of ['6','none'])p.answer(v)
  assert.ok(p.html.includes('خلاصة إجاباتكم'))
  assert.ok(p.html.includes('ننتظر توقيع المدير'))
  const {summary}=visit(...focus('approval'),study,['approval/waitQ','5',{text:'ننتظر توقيع المدير'}],...finish,noEffects)
  assert.ok(summary.listed.find(x=>x.key==='approval').facts.includes('ننتظر توقيع المدير'))
})

test('ازدحام صاحب القرار لا يفتح سؤال غياب البديل المخوّل', () => {
  const {next,model,summary}=visit(...focus('approval'),study,['approval/waitQ','7'],...finish,noEffects)
  assert.equal(model.done,true)
  assert.ok(!model.hist.some(h=>h.key==='approver'||h.key==='refer'))
  assert.equal(summary.listed.find(x=>x.key==='approval').state,'review')
  assert.ok(summary.listed.find(x=>x.key==='approval').facts.some(f=>f.includes('تتجمّع الموافقات عند شخص واحد')))
  const plain=visit(...focus('approval'),study,['approval/waitQ','2'],...finish,noEffects)
  assert.equal(plain.next.key,'approver')
})

test('يمكن إنهاء الاختيار دون سؤال إضافي عن توسيع المراجعة',()=>{
  const first=[...focus('uncertain'),['unclear','unknown'],study]
  const basic=visit(...first,['growth','7'])
  assert.equal(basic.summary.listed[0].label,'لم يتّضح بعد موضع الصعوبة.')
  assert.equal(basic.model.canExpand,true)
  assert.equal(visit(...focus('miss'),study,['miss/resultFocus','1']).next.key,'growth')
  assert.equal(visit(...withOverview('miss'),study,['miss/resultFocus','1']).next.key,'goalCheck')
})

test('إجابة «لا نستطيع تحديد الصعوبة» في التهيئة تبقى بحاجة إلى توضيح', () => {
  const {model,summary}=visit(...focus('onboard'),study,['onboard/startQ','7'],['growth','6'],['effects','none'])
  assert.equal(model.done,true)
  assert.equal(summary.listed.find(x=>x.key==='onboard').state,'ask')
})

test('نقاط القوة تفصل بين العناصر ولا تجعل المسؤوليات قوة تلقائيًا', () => {
  const {summary}=visit(['start','general'],['goals','2'],['goalCheck','2'],['strength',['2','10']],['growth','6'])
  assert.deepEqual(summary.positive,['تعاون الفريق.','وضوح المسؤوليات.'])
  const only=visit(['start','general'],['goals','2'],['goalCheck','2'],['strength','2'],['growth','6'])
  assert.deepEqual(only.summary.positive,['تعاون الفريق.'])
})

test('يُحجب وصف نقطة القوة مع الموضوع الحساس اللاحق دون حذف الخيارات الأخرى أو الأصل عند الرجوع', () => {
  const marker='نص لنقطة قوة خاصة'
  const general=[['start','general'],['goals','1'],['goalCheck','1'],['strength',['2','6'],{text:marker,expand:true}]]
  for (const [id,rest] of [
    ['privacy',[['privacy/scope','study'],['privacy/privacyQ','1']]],
    ['compliance',[['compliance/scope','study']]],
    ['set_safe',[['set_safe/set_safe','prep']]],
    ['info',[study,['info/infoQ','7'],['privacy/privacyQ','1']]],
    ['set_trust',[study,['set_trust/set_trust','speak']]]
  ]) {
    const {model,summary,history}=visit(...general,['generalMenu',id],...rest,['growth','6'])
    assert.ok(model.hiddenDescription,id)
    assert.ok(!JSON.stringify([model,summary]).includes(marker),id)
    assert.deepEqual(summary.positive,['تعاون الفريق.'],id)
    assert.ok(flow.read(history.slice(0,4)).positive.includes(marker))
  }
  const p=page()
  for(const v of ['general','1','1'])p.answer(v)
  p.choose('2');p.choose('6');p.type(marker);p.answer()
  p.answer('6');p.click('expand-summary','data')
  for(const v of ['privacy','study','1'])p.answer(v)
  assert.match(p.html,/حجبنا الوصف/)
  assert.ok(!p.html.includes(marker))
  p.click('edit-answer','3')
  assert.ok(p.html.includes(marker))
  p.click('cancel-edit')
  assert.ok(!p.html.includes(marker))
})

test('يحجب اختيار موضوع حساس ضمن التفاصيل الحقل الحر فورًا حتى قبل المتابعة', () => {
  for(const [topic,other,flag] of [['info','8','7'],['set_trust','trustOther','blame'],['set_trust','trustOther','silence'],['set_trust','trustOther','speak']]){
    const p=page()
    p.answer('focus');p.answer(topic);p.answer('study')
    p.choose(other);p.type('اسم للتجربة');p.choose(flag)
    assert.ok(!p.html.includes('id="extra-text"'),flag)
    assert.match(p.html,/لحماية الخصوصية/)
    p.choose(flag)
    assert.ok(p.html.includes('اسم للتجربة'))
    p.choose(flag);p.answer()
    assert.ok(!p.html.includes('اسم للتجربة'))
  }
})

test('تبدأ حماية الملاحظات الحساسة قبل السؤال المتابع عن اختلاف المعاملة', () => {
  const {model,next}=visit(...focus('set_trust'),study,['set_trust/set_trust',['fair','blame']])
  assert.equal(next.key,'fairArea')
  assert.ok(model.safety.includes('sensitive'))
  assert.equal(flow.allowsText(next.key,['other'],model.safety),false)
})

test('يكفي وصف الخطر مرة واحدة عند الجمع بين المخاطر واستمرار العمل بأي ترتيب', () => {
  for(const [first,second,firstQuestion,secondQuestion,a,b] of [
    ['continuity','risk','continuityQ','risk','3','1'],
    ['continuity','risk','continuityQ','risk','6','2'],
    ['risk','continuity','risk','continuityQ','1','3'],
    ['risk','continuity','risk','continuityQ','2','6']
  ]){
    const steps=[...focus(first,second),study,[first+'/'+firstQuestion,a]]
    const {next}=visit(...steps)
    assert.ok(!next.a.some(([id])=>id===b),first+' → '+second)
    assert.match(next.note,/سبق/)
    assert.ok(flow.valid(next,['covered']))
    assert.ok(!flow.valid(next,['covered','4']))
    const {summary,model}=visit(...steps,[second+'/'+secondQuestion,'covered'],...finish)
    assert.ok(model.done)
    assert.deepEqual(summary.listed.map(r=>r.key),[first])
    const another=visit(...steps,[second+'/'+secondQuestion,'4'],...finish)
    assert.deepEqual(another.summary.listed.map(r=>r.key),[first,second])
  }
})

test('الاختيار المباشر يغني عن وصف المسألة نفسها تحت عنوان آخر دون إلغاء موضوع مستقل', () => {
  for(const [key,other,question,id] of [
    ['risk','capacity','risk','3'],['continuity','handoff','continuityQ','2'],
    ['info','track','infoQ','6'],['keep','retentionRisk','keepQ','5']
  ]){
    const steps=[...focus(key,other),study]
    const {next}=visit(...steps)
    assert.ok(!next.a.some(([v])=>v===id))
    assert.ok(flow.valid(next,['covered']))
    const {next:after,summary}=visit(...steps,[key+'/'+question,'covered'])
    assert.ok(!summary.listed.some(x=>x.key===key))
    assert.ok(!after?.defer,other)
    const only=visit(['start','focus'],['menu',[key,other],{parked:[other]}],study)
    assert.ok(!flow.valid(only.next,['covered']))
  }
})

test('يظل وصف الخطر متاحًا إذا أُجّل الموضوع المشابه أو لم يذكر فيه ذلك الخطر', () => {
  const parked=visit(['start','focus'],['menu',['continuity','risk'],{parked:['continuity']}],study)
  const other=visit(...focus('continuity','risk'),study,['continuity/continuityQ','5'])
  for(const {next} of [parked,other]){
    assert.ok(flow.valid(next,['1','2']))
    assert.ok(!flow.valid(next,['covered']))
  }
})

test('توضح اللغة تعدد الطلبات وتفصل الأثر الإضافي عن الملاحظة الأولى', () => {
  const single=visit(...focus('miss'))
  const multiple=visit(...focus('miss','tech'))
  assert.doesNotMatch(single.next.a.find(a=>a[0]==='mixed')[1],/يختلف/)
  assert.match(multiple.next.a.find(a=>a[0]==='mixed')[1],/يختلف/)
  const {next}=visit(...focus('risk'),study,['risk/risk','1'])
  assert.doesNotMatch(next.note,/على الجميع/)
  const additional=visit(...focus('reach'),['reach/scope','study'],['reach/reachQ','3'],...finish)
  assert.match(additional.next.t,/إضافي/)
  assert.match(additional.summary.listed[0].label,/إكمال/)
})

test('يدل انتظار زميل وتغيّر موعد التطوع على موقفين مختلفين دون افتراض تأخر أو نقص تدريب', () => {
  const tasks=visit(...focus('set_time'),study,['set_time/set_time','short'],['set_time/timeReason','colleague'],...finish,noEffects)
  assert.ok(tasks.model.done)
  assert.ok(tasks.model.issues[0].main.includes(36))
  assert.doesNotMatch(tasks.summary.listed[0].facts.join(' '),/موافقة/)
  const vol=visit(...focus('vol'),study,['vol/volQ',['5','6','schedule']],...finish,noEffects)
  assert.ok(vol.model.done)
  assert.ok(vol.model.issues[0].verify.includes(36))
  assert.ok(!vol.model.issues[0].verify.includes(42))
  assert.match(vol.summary.listed[0].facts.join(' '),/مواعيد/)
  assert.equal(visit(...focus('vol'),study,['vol/volQ','7'],...finish).model.done,true)
  const mixed=visit(...focus('vol'),study,['vol/volQ',['schedule','7']],...finish)
  assert.equal(mixed.next.key,'effects')
})

test('يختلف سؤال متابعة الأهداف ونقاط القوة إن لم تحدد الجهة أهدافًا', () => {
  const general=[['start','general']]
  const noGoals=visit(...general,['goals','5'],['goalCheck','1'])
  assert.equal(noGoals.next.key,'strength')
  assert.ok(!flow.valid(noGoals.next,['1']))
  assert.ok(!flow.valid(visit(...general,['goals','3'],['goalCheck','3']).next,['1']))
  assert.ok(!flow.valid(visit(...general,['goals','1'],['goalCheck','1']).next,['1']))
  const context=visit(...general,['goals','5'],['goalCheck','1'],['strength','2'],['growth','6'])
  assert.ok(context.summary.context.some(c=>c.includes('متابعة التقدّم')))
  assert.doesNotMatch(context.summary.intro,/لا حاجة|لم تظهر مؤشر/)
})

test('القلق بشأن الثقة لا يصبح تقريرًا بأن الثقة تراجعت', () => {
  for(const [option,actual] of [['1',true],['2',false],['3',false],['4',false]]){
    const result=visit(...focus('confidence'),study,['confidence/trustQ',option],...finish)
    assert.equal(result.next?.key,actual?'effects':undefined)
    assert.doesNotMatch(result.summary.listed[0].label,/تراجع ثقة/)
  }
})

test('لا يجبر سؤال القياس الزائر على الاختيار بين مراجعة المؤشرات ومتابعة النتيجة أو إثبات السبب', () => {
  for(const [path,key,internal,external,unsure] of [
    [[...focus('measure'),study],'measure/evidence','1',['2','3'],'4'],
    [[...focus('set_change'),['set_change/set_change','measure']],'set_change/measureGoal','method',['trend','cause'],'unknown']
  ]){
    const {next}=visit(...path)
    assert.ok(!flow.valid(next,[internal,unsure]))
    for(const choices of [[internal,...external],[...external,internal]]){
      const {summary,model}=visit(...path,[key,choices])
      const row=summary.listed[0]
      assert.equal(row.state,'review')
      assert.equal(row.external.length,2)
      assert.ok(row.partial)
      assert.ok(model.issues[0].main.includes(43))
      assert.equal(model.next.key,'growth')
    }
    const outside=visit(...path,[key,external])
    assert.ok(outside.model.done)
    assert.equal(outside.summary.listed[0].state,'out')
    assert.equal(outside.summary.listed[0].external.length,2)
  }
})

test('تتضمن الخلاصة سؤال تحقق عمليًا مرتبطًا بما وصفه الزائر دون تشخيص السبب', () => {
  const vol=visit(...focus('vol'),study,['vol/volQ',['5','6','schedule']],...finish,noEffects)
  const first=vol.summary.listed[0]
  assert.match(first.check,/الدعوة|المشاركة/)
  assert.match(first.check,/الموعد|المواعيد/)
  const visitOrder=visit(...focus('reach'),['reach/scope','study'],['reach/reachQ','3'],...finish,noEffects)
  assert.match(visitOrder.summary.listed[0].check,/آخر خطوة/)
  const late=visit(...focus('pay'),['pay/scope','study'],['pay/payQ','1'],['pay/payStep','1'],['pay/waitQ','7'])
  assert.match(late.summary.listed[0].check,/الموافقة|الاعتماد/)
  const future=visit(...focus('continuity'),study,['continuity/continuityQ','3'],...finish)
  assert.match(future.summary.listed[0].check,/غياب|غاب/)
  assert.ok(!future.model.hist.some(h=>h.key==='effects'))
})

test('يُقترح التحقق للموضوع المختار فقط، مع فصل المؤجل والخارجي والمحسوم', () => {
  const {summary}=visit(['start','focus'],['menu',['priority','measure','miss','vol'],{parked:['miss']}],study,
    ['priority/priorityQ','4'],['measure/evidence','3'],['vol/volQ','6'],...finish,noEffects)
  assert.deepEqual(summary.listed.filter(r=>r.check).map(r=>r.key),['vol'])
  for(const row of summary.listed.filter(r=>r.key!=='vol'))assert.ok(!row.check)
  const p=page()
  for(const step of ['focus','tech','external'])p.answer(step)
  assert.doesNotMatch(p.html,/اطلبوا الخدمة|سؤال للتحقّق|لقاء استيضاح|حجز/)
  assert.match(p.html,/طباعة الخلاصة/)
})

test('لا يتضاعف اسم المجال أو يختفي الوصف الحر عند تفريق المواقف المختارة', () => {
  const p=page()
  for(const v of ['focus','complain','study','1','6','none'])p.answer(v)
  const summary=p.html.split('class="answers-review"')[0]
  assert.doesNotMatch(summary,/الشكاوى · في تسجيل/)
  assert.match(summary,/سؤال للتحقّق/)
  for(const [topic,base,other] of [['set_time','schedule','timeOther'],['set_change','grow','changeOther'],['set_trust','drive','trustOther']]){
    const vars=topic==='set_change'?focus(topic):[...focus(topic),study]
    const supplied='مثال فريد على حالة مختلفة'
    const entry=visit(...vars,[topic+'/'+topic,[base,other],{text:supplied}])
    const specific=entry.summary.listed.find(r=>r.key===topic+'.'+other)
    assert.ok(specific.facts.includes(supplied),topic)
    assert.ok(!entry.summary.listed.find(r=>r.key===topic+'.'+base).facts.includes(supplied))
  }
})

test('عند التأجيل من سؤال لاحق لا تُعرض الإجابة السابقة للاستخدام في موضوع مستقل', () => {
  const {next}=visit(...focus('continuity','boss'),study,['continuity/continuityQ','1'],['continuity/absenceQ',[],{defer:true}])
  assert.equal(next.key,'absenceQ')
  assert.ok(!next.previous)
})

test('اقتراحات الخلاصة لا تعتمد على أسماء أشخاص أو أداة أو ثمن وتوجد لكل مدخل مباشر', () => {
  for(const [topic] of data.qs.menu.a){
    let history=flow.submit(flow.submit([],['focus']),[topic])
    for(let step=0;step<24;step++){
      const {next}=flow.read(history)
      if(!next)break
      const value=({intent:'study',scope:'study',growth:'6',effects:'none',roles:'6'})[next.key]||next.a[0][0]
      history=flow.submit(history,[value])
    }
    const model=flow.read(history)
    assert.ok(model.done,topic)
    for(const row of flow.summary(model).listed){
      if(!['review','ask'].includes(row.state)){assert.ok(!row.check);continue}
      assert.match(row.check,/؟$/,topic)
      assert.doesNotMatch(row.check,/سبب المشكلة هو|نوصي|بالتأكيد|سعر|اسم الموظف|تفاصيل الحادثة|رقم الهوية|أداة التشخيص/,topic)
    }
  }
})

test('تتاح نظرة عامة دون افتعال مشكلة أو تشخيص أو نفي للحاجة', () => {
  const open=visit(['start','general'],['goals','5'])
  assert.ok(open.next.a.some(([,label])=>label.includes('اليومي')))
  const before=visit(['start','general'],['goals','5'],['goalCheck','daily'],['strength','2'])
  assert.equal(before.next.key,'growth')
  const {model,summary}=visit(['start','general'],['goals','5'],['goalCheck','daily'],['strength','2'],['growth','6'])
  assert.ok(model.done)
  assert.deepEqual(summary.listed,[])
  assert.match(summary.context.join(' '),/اليومي/)
  assert.doesNotMatch(summary.intro,/تشخيص أعمق|حاجة|لقاء/)
  const limited=visit(['start','general'],['goals','4'],['goalCheck','4'],['strength','7'],['growth','7'])
  assert.ok(limited.model.done)
  assert.equal(limited.summary.listed.length,0)
  assert.match(limited.summary.intro,/المعلومات/)
})

test('ترتبط مراجعة التطوع بعدم العودة وتغيّر الموعد معًا دون افتراض أنه السبب', () => {
  const {summary,next}=visit(...focus('vol'),study,['vol/volQ',['6','schedule']])
  assert.match(next.note,/عمومًا/)
  assert.match(summary.listed[0].check,/الدعوة|العودة/)
  assert.match(summary.listed[0].check,/الموعد|المواعيد/)
  assert.doesNotMatch(summary.listed[0].check,/بسبب|السبب/)
})

test('الخيارات الستة للإحالة لا تحوّل تأخّر الإحالة إلى تأخّر القرار', () => {
  const ready=[...absentApprover,noEffects,['approval/approver','1']]
  const prompt=visit(...ready).next
  assert.equal(prompt.a.length,6)
  const {summary}=visit(...ready,['approval/refer','2'],['roles','6'])
  const row=summary.listed[0]
  assert.match(row.check,/قبل الإحالة|قبل أن يصل/)
  assert.match(row.facts.join(' '),/تأخّر الإحالة|متأخرًا/)
  assert.doesNotMatch(row.facts.join(' '),/تجاوز.*مهلة|صدر القرار|تأخّر القرار/)
  assert.match(visit(...ready,['approval/refer','3'],['roles','6']).summary.listed[0].check,/بعد/)
})

test('الرجوع أثناء التعديل ثم تغيير إجابة أسبق لا يستعيد موضوعات أُزيلت', () => {
  const p=page()
  for(const v of ['focus','miss','study','2','6','none'])p.answer(v)
  p.click('edit-answer','2');p.click('back')
  p.choose('miss');p.answer('decline');p.answer('study')
  assert.ok(p.html.includes(data.qs.resultFocus.t))
  assert.ok(p.html.includes(data.inventory.decline.tx))
  assert.ok(!p.html.includes(data.inventory.miss.tx))
  p.click('cancel-edit')
  assert.ok(p.html.includes(data.inventory.miss.tx))
})

test('البحث في الموضوعات يفهم كلمات الزائر ويجد تفاصيل غير ظاهرة دون عرض موضوع مستبعد', () => {
  const expected=[
    ['الاستقالات','keep'],['استقالة','keep'],['تأخير الرواتب','pay'],['تَأخُّر الموافقات','approval'],['مواعيد المتطوعين','vol'],
    ['طلبات ما تكتمل','reach'],['اعاده ادخال البيانات','duplicateWork'],
    ['السـداد','pay'],['ننتظر زميل','set_time'],['نسخ الملفات','info'],
    ['تسرب معلومات','privacy'],['صلاحيات الدخول','tech'],['تداخل الأدوار','ownership']
  ]
  for(const key of ['menu','generalMenu']){
    for(const [words,id] of expected){
      const matches=flow.findTopics(data.qs[key],words)
      assert.ok(matches.some(m=>m.id===id),key+' · '+words)
      assert.equal(new Set(matches.map(m=>m.id)).size,matches.length)
    }
    assert.deepEqual(flow.findTopics(data.qs[key],' '),[])
    assert.deepEqual(flow.findTopics(data.qs[key],'ززننرر'),[])
  }
  const {next}=visit(...withOverview('approval'),study,['approval/waitQ','7'],['goals','1'],['goalCheck','1'],['strength','7',{expand:true}])
  assert.equal(next.key,'generalMenu')
  assert.ok(!flow.findTopics(next,'موافقة').some(m=>m.id==='approval'))
})

test('يمكن البحث والتحديد من أكثر من مجال ومراجعة الاختيارات دون نقل كلمات البحث للخلاصة', () => {
  const p=page()
  p.answer('focus')
  assert.match(p.html,/id="topic-search"/)
  p.search('استقالات')
  assert.match(p.html,/data-id="keep"/)
  assert.doesNotMatch(p.html,/data-id="complain"/)
  p.choose('keep')
  assert.match(p.html,/مراجعة الاختيارات/)
  p.search('المتطوعين')
  p.choose('vol')
  p.click('toggle-park','keep')
  p.search('غيرموجود<مثال>')
  assert.doesNotMatch(p.html,/<مثال>/)
  assert.match(p.html,/لم نجد/)
  p.click('clear-search')
  assert.ok(p.html.includes('class="park-chip parked"'))
  p.answer()
  for(const v of ['study','7','6'])p.answer(v)
  assert.match(p.html,/خلاصة إجاباتكم/)
  assert.doesNotMatch(p.html,/غيرموجود/)
  assert.match(p.html,/مؤجّل باختياركم/)
})

test('يمكن إزالة اختيار واحد من قائمة المراجعة دون المساس ببقية الاختيارات', () => {
  const p=page()
  p.answer('focus');p.axis('hr');p.axis('res');p.answer();p.answer('vol');p.choose('miss')
  p.click('toggle-park','miss')
  p.click('remove-topic','vol')
  assert.ok(p.html.includes('data-action="submit" disabled'))
  p.click('toggle-park','miss')
  p.answer();p.answer('study')
  assert.ok(p.html.includes(data.qs.resultFocus.t))
  p.click('back');p.click('back')
  p.click('back')
  assert.ok(p.html.includes('data-id="vol" aria-pressed="false"'))
})

test('يجد صاحب المنشأة الربح والتكلفة دون افتراض انخفاض المبيعات أو نقص الموارد', () => {
  for(const [query,topic] of [['ربح','miss'],['الربح المستهدف','miss'],['تراجع الأرباح','decline'],['تكلفة','cost'],['تكاليف المواد','cost'],['ارتفعت تكلفة الطلب','cost']]){
    assert.ok(flow.findTopics(data.qs.menu,query).some(m=>m.id===topic),query)
  }
  const {summary,model}=visit(...focus('miss','cost'),study,['miss/resultFocus','margin'],['cost/costQ','material'],...finish,noEffects)
  assert.ok(model.done)
  assert.deepEqual(summary.listed.map(r=>r.key),['miss','cost'])
  assert.match(summary.listed[0].check,/المبيعات|الطلبات/)
  assert.match(summary.listed[1].check,/المواد/)
  assert.doesNotMatch(JSON.stringify(summary),/قلّت الطلبات|لا نستفيد منها|تراجع الطلب/)
  assert.ok(!model.hist.some(h=>h.key==='roles'))
})

test('ارتفاع التكلفة وحده لا يفتح المسؤوليات ولا يُطلب مرتين، والجهد الزائد يفتحها مرة', () => {
  const start=[...focus('cost'),['cost/scope','study']]
  const cost=[...start,['cost/costQ','rate'],...finish]
  const q=visit(...cost).next
  assert.equal(q.key,'effects')
  assert.ok(!flow.valid(q,['cost'])&&!flow.valid(q,['both']))
  assert.ok(flow.valid(q,['effort']))
  assert.ok(visit(...cost,noEffects).model.done)
  assert.equal(visit(...cost,['effects','effort']).next.key,'roles')
  const effort=[...start,['cost/costQ',['effort','material']],...finish]
  assert.ok(!flow.valid(visit(...effort).next,['effort']))
  assert.equal(visit(...effort,noEffects).next.key,'roles')
  const external=visit(...focus('cost'),['cost/scope','external'])
  assert.ok(external.model.done)
  assert.equal(external.summary.listed[0].state,'out')
  assert.match(external.summary.listed[0].external.join(' '),/مالي|محاسبي/)
})

test('يتمايز التأخّر في تجهيز الجهاز عن تأخّر الصلاحيات ويُراعى تغيّر المهارات بعد التعيين', () => {
  const onboard=visit(...focus('onboard'),study)
  assert.ok(flow.valid(onboard.next,['hardware','2']))
  const paths=[['hardware'],['2'],['hardware','2']]
  for(const select of paths){
    const path=visit(...focus('onboard'),study,['onboard/startQ',select],...finish,noEffects)
    assert.equal(path.next.key,'roles')
    const row=path.summary.listed[0]
    assert.equal(row.facts.join(' ').includes('الأجهزة'),select.includes('hardware'))
    assert.equal(row.facts.join(' ').includes('صلاحيات'),select.includes('2'))
    assert.match(row.check,/طلب|وقت|متى/)
  }
  const skill=visit(...focus('skills'),study,['skills/skillsQ','3'],...finish,noEffects)
  assert.match(skill.summary.listed[0].check,/تغيّر/)
  assert.deepEqual(skill.model.issues[0].main,[])
  assert.ok(!skill.model.issues[0].verify.includes(39))
})

test('يفرّق وصف المسؤوليات بين ما لاحظه الفريق وما يجهله المجيب شخصيًا', () => {
  const steps=[...focus('onboard'),study,['onboard/startQ','2'],...finish,noEffects]
  const q=visit(...steps).next
  for(const key of [q,data.qs.roleDetail]){
    assert.match(key.a.find(([v])=>v==='5')[1],/للفريق/)
    assert.match(key.a.at(-1)[1],/لا أعرف|لا أملك|ليست لديّ/)
    assert.match(key.note,/شخصي|معلومات/)
  }
  const unknown=visit(...steps,['roles','7'])
  assert.deepEqual(unknown.summary.listed.map(r=>r.key),['onboard'])
  assert.match(unknown.summary.listed[0].check,/صلاحيات/)
  assert.doesNotMatch(unknown.summary.listed[0].check,/الأجهزة/)
  const known=visit(...steps,['roles','5'])
  assert.match(known.summary.listed.find(x=>x.key==='roleSignal').check,/صلاحية/)
  assert.match(visit(...focus('ownership'),study,['ownership/roleDetail','5']).summary.listed[0].check,/صلاحية/)
  assert.match(data.qs.skillsQ.a.find(([v])=>v==='3')[1],/النظام/)
})

test('يتعلّق سؤال المسؤولية بالموقف الموصوف تحديدًا',()=>{
  for(const [value,match] of [['1',/إسناد|كلّف/],['2',/التنفيذ|إنجاز/],['3',/تنتقل|تسليم/],['4',/تكرار|مرّتين/],['5',/صلاحية/]]){
    const {summary}=visit(...focus('lateTask'),study,...finish,noEffects,['roles',value])
    assert.match(summary.listed.find(x=>x.key==='roleSignal').check,match)
  }
})

test('إذا اتّضح الموضوع بعد بداية غير محدّدة لا تبقى الحيرة موضوعًا ثانيًا', () => {
  const first=[...focus('uncertain'),['unclear','unknown'],study]
  const growth=visit(...first,['growth',['8','3']],noEffects)
  assert.deepEqual(growth.summary.listed.map(x=>x.key),['grew'])
  assert.deepEqual(growth.summary.context,[data.qs.growth.a.find(([id])=>id==='8')[1]])
  assert.equal(growth.model.hist.find(h=>h.key==='unclear').answer[0],'unknown')
  const general=[...withOverview('uncertain'),['unclear','unknown'],study,['goals','2'],['goalCheck','1'],['strength','2',{expand:true}]]
  assert.doesNotMatch(visit(...general).next.t,/آخر/)
  const specific=visit(...general,['generalMenu','variance'],['growth','6'],noEffects)
  assert.deepEqual(specific.summary.listed.map(x=>x.key),['variance'])
  const unsure=visit(...general.slice(0,-1),['strength','7'],['growth','7'])
  assert.deepEqual(unsure.summary.listed.map(x=>x.key),['unknownState'])
  assert.equal(visit(...first,...finish).summary.listed[0].key,'unknownState')
})

test('نقص المعلومات في المراجعة العامة لا يضيف مشكلة ولا ينفيها',()=>{
  const first=[['start','general'],['goals','4'],['goalCheck','4'],['strength','7']]
  const only=visit(...first,['growth','7'])
  assert.deepEqual(only.summary.listed,[])
  assert.match(only.summary.intro,/المعلومات/)
  assert.doesNotMatch(only.summary.intro,/نظرة عامة|حاجة|لقاء/)
  const clear=visit(...first,['growth','4'],noEffects)
  assert.deepEqual(clear.summary.listed.map(x=>x.key),['grew'])
  const extended=visit(...withOverview('variance'),study,...first.slice(1),['growth','6'],noEffects)
  assert.deepEqual(extended.summary.listed.map(x=>x.key),['variance'])
})

test('الموقف الآخر يبقى مستقلًا إذا تبعته ملاحظة عن النمو أو المسؤوليات، مع حجب المؤجل والحساس',()=>{
  const v='وصف حالة مستقلة'
  const first=[...focus('uncertain'),['unclear','other',{text:v}],['problemSignal/scope','study']]
  const separate=visit(...first,['growth','3'],['effects','effort'],['roles','3'])
  assert.deepEqual(separate.summary.listed.map(x=>x.key),['problemSignal','grew','roleSignal'])
  assert.deepEqual(separate.summary.listed[0].facts,[v])
  assert.ok(!separate.summary.listed.slice(1).some(x=>x.facts.includes(v)))
  const parked=visit(...focus('uncertain'),['unclear',['other','lateTask'],{text:v,parked:['other']}],study,...finish,noEffects,['roles','6'])
  assert.ok(!JSON.stringify([parked.model,parked.summary]).includes(v))
  const delayed=visit(...focus('uncertain'),['unclear',['other','lateTask'],{text:v}],['intent','mixed'],['problemSignal/scope',[],{defer:true}],['lateTask/scope','study'],...finish,noEffects,['roles','6'])
  assert.ok(!JSON.stringify([delayed.model,delayed.summary]).includes(v))
  const safe=visit(...withOverview('uncertain'),...first.slice(2),['goals','2'],['goalCheck','2'],['strength','2',{expand:true}],['generalMenu','compliance'])
  assert.ok(!JSON.stringify([safe.model,safe.summary]).includes(v))
  assert.ok(safe.model.hiddenDescription)
})

const boardFor=(...steps)=>{
  const {model,summary}=visit(...steps)
  assert.ok(model.done,model.next?.id)
  return results.build(model,summary)
}
const generalStart=[['start','general'],['goals','1'],['goalCheck','1']]
const area=(board,id)=>board.cards.find(c=>c.id===id)

test('المراجعة العامة تتجاوز سؤال المشكلات وتحوّل الجوانب المتروكة إلى فرص فقط',()=>{
  const quick=visit(...generalStart,['strength',['2','10'],{skipped:['5']}],['growth','6'])
  assert.deepEqual(quick.model.hist.map(x=>x.key),['start','goals','goalCheck','strength','growth'])
  assert.equal(quick.model.issues.length,0)
  const board=results.build(quick.model,quick.summary)
  assert.equal(board.cards.length,9)
  assert.equal(board.counts.issue+board.counts.risk,0)
  assert.equal(area(board,'money').status,'unknown')
  assert.equal(area(board,'people').status,'good')
  assert.equal(area(board,'hr').status,'improve')
  assert.equal(area(board,'flow').status,'good')
  assert.equal(board.counts.improve,6)
  const blank=boardFor(...generalStart,['strength','7'],['growth','6'])
  assert.equal(blank.counts.improve,0)
  const all=boardFor(...generalStart,['strength','none'],['growth','6'])
  assert.equal(all.counts.improve,9)
  const focused=boardFor(...focus('lateTask'),study,...finish,noEffects,['roles','6'])
  assert.deepEqual(focused.cards.map(c=>c.id),['flow'])
})

test('كل تركيبات الجوانب التسعة تفرّق بين المتروك والمحدّد والمتجاوز دون ازدواج',()=>{
  const all=data.strengthAreas.map(([id])=>id)
  assert.equal(all.length,9)
  for(let n=0;n<3**all.length;n++){
    let code=n
    const selected=[],skipped=[],unmarked=[]
    for(const id of all){
      ;[selected,skipped,unmarked][code%3].push(id)
      code=Math.floor(code/3)
    }
    const p=flow.strengthProfile(selected,skipped)
    for(const [items,expected] of [[p.good,selected],[p.improve,unmarked],[p.unknown,skipped]])assert.deepEqual(items.map(a=>a.id),expected)
  }
})

test('توقف العمل فعليًا يختلف عن الاعتماد على شخص بلا بديل، ولا نعد المحور مرتين',()=>{
  const start=[...focus('continuity'),study]
  const risk=boardFor(...start,['continuity/continuityQ','3'],...finish)
  assert.equal(area(risk,'future').status,'risk')
  const mixed=boardFor(...start,['continuity/continuityQ',['1','3']],['continuity/absenceQ','3'],...finish,noEffects)
  assert.equal(mixed.cards.length,1)
  assert.deepEqual(area(mixed,'future').flags,['issue','risk'])
  assert.equal(mixed.counts.issue,1)
  assert.equal(mixed.counts.risk,0)
  const prep=boardFor(...focus('set_change'),['set_change/set_change','plan'],...finish)
  assert.equal(area(prep,'future').status,'improve')
  const noSign=boardFor(...focus('risk'),study,['risk/risk','6'],...finish)
  assert.equal(noSign.cards[0].status,'unknown')
})

test('المؤجل والمتخصّص وما لم يُحسم لا يلوّن المحور كأنه مشكلة أو قوة',()=>{
  const later=boardFor(['start','focus'],['menu',['delivery','source'],{parked:['delivery']}],study,...finish)
  assert.equal(area(later,'client').status,'unknown')
  assert.equal(area(later,'money').status,'risk')
  const help=boardFor(...focus('tech'),['tech/scope','external'])
  assert.equal(help.cards[0].status,'unknown')
  const unclear=boardFor(...focus('uncertain'),['unclear','unknown'],study,...finish)
  assert.equal(unclear.cards[0].status,'unknown')
  const noConcern=boardFor(...focus('priority'),study,['priority/priorityQ','1'],...finish,noEffects)
  assert.equal(area(noConcern,'admin').status,'unknown')
})

test('وضوح المسؤوليات الذي ذكره الزائر يغني عن إعادتها ولا يستبعد مشكلة صريحة',()=>{
  const start=[...generalStart,['strength','10',{expand:true}]]
  const delayed=visit(...start,['generalMenu','lateTask'],study,...finish,noEffects)
  assert.ok(delayed.model.done)
  assert.ok(!delayed.model.hist.some(x=>x.key==='roles'))
  const specific=boardFor(...start,['generalMenu','ownership'],study,['ownership/roleDetail','3'],...finish,noEffects)
  assert.deepEqual(area(specific,'flow').flags,['issue','good'])
  const incomplete=visit(...generalStart,['strength','2',{expand:true}],['generalMenu','lateTask'],study,...finish,noEffects)
  assert.equal(incomplete.next.key,'roles')
})

test('النتيجة تميّز جودة النتائج عن تحقق الأهداف وتتفادى تكرار عدم تحقق الهدف ضمن الأثر',()=>{
  const first=[['start','general'],['goals','2'],['goalCheck','1'],['strength','9'],['growth','6']]
  const some=area(boardFor(...first),'res')
  assert.deepEqual(some.flags,['improve','good'])
  assert.ok(some.items.find(item=>item.label?.includes('بعض')))
  const unknown=boardFor(['start','general'],['goals','4'],['goalCheck','4'],['strength','7'],['growth','7'])
  assert.equal(unknown.counts.unknown,9)
  const miss=visit(...focus('miss'),study,['miss/resultFocus','1'],...finish)
  assert.ok(!flow.valid(miss.next,['target']))
})

test('يمكن تفصيل محور من الخلاصة ثم العودة دون إعادة سؤال طريقة العمل أو تغيير محور مستقل',()=>{
  const p=page()
  for(const id of ['general','2','1','2','6'])p.answer(id)
  assert.match(p.html,/class="diagnosis-board"/)
  p.click('open-card','hr')
  assert.match(p.html,/data-id="hr" aria-expanded="true"/)
  p.click('expand-summary','hr')
  assert.ok(p.html.includes(data.inventory.vol.tx))
  assert.ok(!p.html.includes('data-action="toggle-opt" data-id="lateTask"'))
  p.answer('vol');p.answer('study');p.answer('7')
  assert.ok(p.html.includes('خلاصة إجاباتكم'))
  assert.match(p.html,/axis-card signal-risk" data-action="open-card" data-id="hr"/)
  p.click('expand-summary','flow');p.answer('lateTask')
  assert.match(p.html,/الأثر الإضافي/)
  p.answer('none');p.answer('6')
  assert.match(p.html,/axis-card signal-issue" data-action="open-card" data-id="flow"/)
  assert.match(p.html,/axis-card signal-risk" data-action="open-card" data-id="hr"/)
})

test('عامل الخطر الموصوف يختلف في التفاصيل عن قلق مستقبلي بلا عامل محدد',()=>{
  const source=area(boardFor(...focus('source'),study,...finish),'money')
  assert.equal(source.status,'risk')
  assert.equal(source.items[0].risk.kind,'factor')
  assert.match(source.items[0].risk.consequence,/إذا|عند/)
  const funding=area(boardFor(...focus('fund'),['fund/scope','study'],['fund/fundQ','5'],...finish),'money')
  assert.equal(funding.status,'risk')
  assert.equal(funding.items[0].risk.kind,'concern')
  assert.ok(!funding.items[0].risk.consequence.includes('انقطع التمويل بالفعل'))
  const user=page()
  for(const v of ['focus','fund','study','5','6'])user.answer(v)
  assert.match(user.html,/خطر محتمل/)
  assert.ok(!user.html.split('class="answers-review"')[0].includes('تعطّل التمويل'))
})

test('عند اجتماع مشكلة وخطر يتضح ما حدث وما قد يحدث في كل حالة',()=>{
  const coverage=area(boardFor(...focus('vol'),study,['vol/volQ',['5','7']],...finish,noEffects),'hr')
  const item=coverage.items[0]
  assert.deepEqual(item.flags,['issue','risk'])
  assert.match(item.risk.signs.join(' '),/عدد كاف/)
  assert.doesNotMatch(item.risk.signs.join(' '),/إتمام ما اتّفقنا/)
  const continuity=area(boardFor(...focus('continuity'),study,['continuity/continuityQ',['1','5','6']],['continuity/absenceQ','2'],...finish,noEffects),'future')
  assert.equal(continuity.items[0].risk.signs.length,2)
  assert.doesNotMatch(continuity.items[0].risk.signs.join(' '),/تأخّر العمل/)
  assert.match(continuity.items[0].risk.consequence,/نظام|التوريد/)
})

test('مجهول الإحالة وارتفاع الإجمالي مع حجم الطلبات لا يثبتان مشكلة قائمة بذاتهما',()=>{
  const approval=[...focus('approval'),study,['approval/waitQ','2'],...finish,noEffects,['approval/approver','1']]
  for(const answer of ['1','5','6']){
    const issue=area(boardFor(...approval,['approval/refer',answer]),'flow')
    assert.equal(issue.status,'unknown')
  }
  const cost=area(boardFor(...focus('cost'),['cost/scope','study'],['cost/costQ','volume'],...finish),'money')
  assert.equal(cost.status,'unknown')
  assert.match(cost.items[0].row.check,/الطلب الواحد/)
  const effort=area(boardFor(...focus('cost'),['cost/scope','study'],['cost/costQ',['volume','effort']],...finish,noEffects,['roles','6']),'money')
  assert.equal(effort.status,'issue')
})

test('يُسأل المتأخّر في السداد عن المواعيد التي توفر فيها المبلغ ولا يتعارض بعض مع معظم',()=>{
  const first=[...focus('pay'),['pay/scope','study']]
  const availability=visit(...first).next
  assert.equal(availability.a.length,4)
  assert.doesNotMatch(availability.a.flat().join(' '),/معظم/)
  const mixed=visit(...first,['pay/payQ','3'])
  assert.match(mixed.next.t,/توفّر/)
  assert.doesNotMatch(visit(...first,['pay/payQ','1']).next.t,/المواعيد التي/)
  const summary=visit(...first,['pay/payQ','3'],['pay/payStep','2'],...finish,noEffects,['roles','6']).summary
  assert.equal(summary.listed[0].partial,true)
  assert.match(summary.listed[0].facts.join(' '),/بعض/)
})

test('سؤال التوريد يصف ما وصل ولا يفترض علم الزائر بعمل المورّد أو وصول الطلب فعلاً',()=>{
  const first=[...focus('buy'),['buy/scope','study']]
  const pending=visit(...first).next
  assert.doesNotMatch(pending.a.find(([id])=>id==='2')[1],/لم يبدأ/)
  assert.match(pending.a.find(([id])=>id==='2')[1],/لم يصل/)
  for(const [value,expected] of [['1',/إصدار|صدور/],['2',/متابعة|تحديث/],['4',/الباقي|المتبقّي/],['3',/فحص|استلام/],['8',/الإلغاء|التعذّر|تعذّر/]]){
    const info=visit(...first,['buy/buyQ',value]).summary.listed[0]
    assert.match(info.check,expected)
    assert.doesNotMatch(info.check,/وصلت المواد فعلًا/)
  }
})

test('لا يلزم خيار ثالث لزيادة الجهد والتكلفة، وتبقى بقية الآثار مستقلة',()=>{
  const start=[...focus('decisions'),study,...finish]
  const q=visit(...start).next
  const a=flow.toggle(q,flow.toggle(q,[],'effort'),'cost')
  assert.deepEqual(a,['effort','cost'])
  assert.deepEqual(flow.toggle(q,a,'effort'),['cost'])
  assert.deepEqual(flow.toggle(q,a,'none'),['none'])
  const {model,summary}=visit(...start,['effects',['cost','quality','effort']],['roles','6'])
  assert.equal(model.hist.filter(h=>h.key==='roles').length,1)
  assert.deepEqual(summary.effects,['زاد الجهد والتكلفة معًا.','تراجعت جودة العمل أو تكرّرت الأخطاء.'])
  assert.ok(visit(...start,['effects','cost']).model.done)
})

test('المتابعة للفهم من آخر محور تغني عن سؤال نوع المساعدة وتحفظ سبل الطلب الأخرى',()=>{
  const p=page()
  p.answer('focus');p.axis('flow');p.axis('hr');p.answer()
  p.choose('approval');assert.doesNotMatch(p.html,/data-action="continue-study"/);p.answer()
  p.choose('vol');assert.match(p.html,/data-action="continue-study"/)
  p.click('continue-study')
  assert.match(p.html,/ماذا يحدث عادةً/)
  assert.doesNotMatch(p.html,/ما نوع المساعدة/)
  p.click('back')
  assert.match(p.html,/المحور ٢ من ٢/)
  p.answer()
  assert.match(p.html,/ما نوع المساعدة/)
  p.answer('execute')
  assert.match(p.html,/خلاصة إجاباتكم/)
  assert.doesNotMatch(p.html,/سؤال للتحقّق/)
})

test('تظل الأسئلة التخصصية عند الحاجة ويتاح الاختصار لمن بدأ بموقف غير محدد',()=>{
  const special=page()
  special.answer('focus');special.axis('money');special.answer();special.choose('cost')
  assert.doesNotMatch(special.html,/data-action="continue-study"/)
  special.answer()
  assert.match(special.html,/المختص|مختصّ/)
  const p=page()
  p.answer('focus');p.answer('uncertain');p.choose('unknown');p.click('continue-study')
  assert.match(p.html,/طريقة العمل الحالية/)
  p.answer('7')
  assert.match(p.html,/خلاصة إجاباتكم/)
  const step=visit(['start','focus'],['menu','lateTask',{study:true}])
  assert.equal(step.next.key,'growth')
  assert.deepEqual(step.model.hist.map(h=>h.key),['start','menu'])
})

test('التحديد الجماعي يخص الجوانب المتبقية فقط ولا يلغي ما استبعده الزائر',()=>{
  const p=page()
  for(const id of ['general','1','1'])p.answer(id)
  p.click('skip-strength','5')
  assert.match(p.html,/تحديد الباقي/)
  p.click('all-strengths')
  assert.match(p.html,/data-action="skip-strength" data-id="5" aria-pressed="true"/)
  assert.match(p.html,/data-action="toggle-opt" data-id="5" aria-pressed="false"/)
  p.click('all-strengths')
  assert.match(p.html,/الجوانب المتبقية تحتاج إلى اهتمام/)
  p.answer('none');p.answer('6')
  assert.match(p.html,/axis-card signal-unknown" data-action="open-card" data-id="money"/)
  assert.match(p.html,/axis-card signal-improve" data-action="open-card" data-id="people"/)
  assert.match(p.html,/الجوانب المتبقية تحتاج إلى اهتمام/)
  p.click('edit-answer','3')
  assert.match(p.html,/data-action="skip-strength" data-id="5" aria-pressed="true"/)
})

test('لا يضاف نص سابق عند إعادة الاستخدام إلا بنقل الإجابة والوصف معًا وبعيدًا عن الحالة الحساسة',()=>{
  const phrase='مثال على اختلاف مواصفات المنتج'
  const start=[...focus('miss','decline'),study,['miss/resultFocus','5',{text:phrase}]]
  const prior=visit(...start).next.previous
  assert.equal(prior.text,phrase)
  const reused=visit(...start,['decline/resultFocus','5',{reuse:true}])
  assert.ok(reused.summary.listed[1].facts.includes(phrase))
  const fresh=visit(...start,['decline/resultFocus','5'])
  assert.ok(!fresh.summary.listed[1].facts.includes(phrase))
  const safe=visit(...focus('miss','decline','privacy'),study,['miss/resultFocus','5',{text:phrase}])
  assert.equal(safe.next.previous.text,undefined)
  const p=page()
  p.answer('focus');p.axis('res');p.answer();p.choose('miss');p.choose('decline')
  p.click('continue-study');p.choose('5');p.type(phrase);p.answer()
  assert.match(p.html,/استخدام الإجابة والوصف/)
  assert.ok(p.html.includes(phrase))
})

test('لا نسأل عن أثر إضافي عند الاستطلاع أو الوقاية أو غياب وصف صعوبة',()=>{
  for(const [topic,questions,status] of [
    ['vol',[study,['vol/volQ','9']],'unknown'],
    ['vol',[study,['vol/volQ','8',{text:'جانب نود فهمه'}]],'unknown'],
    ['confidence',[study,['confidence/trustQ','2']],'risk'],
    ['uncertain',[['unclear','other',{text:'موقف محايد'}],['problemSignal/scope','study']],'unknown'],
    ['delegate',[study],'risk'],
    ['external',[['external/scope','study'],['external/externalQ','3']],'improve'],
    ['external',[['external/scope','study'],['external/externalQ','4']],'unknown'],
    ['privacy',[['privacy/scope','study'],['privacy/privacyQ','2']],'unknown'],
    ['cost',[['cost/scope','study'],['cost/costQ','volume']],'unknown']
  ]){
    const {model,summary}=visit(...focus(topic),...questions,...finish)
    assert.equal(model.done,true,topic+' '+model.next?.key)
    assert.equal(results.build(model).cards[0].status,status,topic)
    if(topic==='privacy')assert.ok(summary.safety.length)
  }
})

test('المشكلة المصرّح بها تظلّ ظاهرة وحدها أو مع الخطر، ولا نستنتجها من عبارة عامة',()=>{
  const extra=[...focus('extra'),['extra/scope','study']]
  assert.match(visit(...extra).next.a[0][1],/صعوبة|مشكلة/)
  const named=boardFor(...extra,['extra/otherKind','1',{text:'تعذّر إتمام المراجعة'}],...finish,noEffects)
  assert.equal(named.cards[0].status,'issue')
  assert.equal(boardFor(...extra,['extra/otherKind','4'],...finish).cards[0].status,'unknown')
  const together=visit(...focus('vol','confidence','delegate'),study,['vol/volQ','9'],['confidence/trustQ',['1','3']],...finish,noEffects)
  assert.equal(together.model.hist.filter(h=>h.key==='effects').length,1)
  const board=results.build(together.model)
  assert.deepEqual(area(board,'client').flags,['issue','risk'])
  assert.equal(area(board,'admin').status,'risk')
  assert.equal(area(board,'hr').status,'unknown')
  const actual=visit(...focus('vol'),study,['vol/volQ',['4','7','8']],...finish)
  assert.equal(actual.next.key,'effects')
})

test('يقتصر سؤال الاعتماد على شخص على ما لم يُذكر بعد ولا يكرّر المؤشّر',()=>{
  const first=visit(...focus('delegate'),study)
  assert.equal(first.next.key,'growth')
  const getLabel=result=>result.next.a.find(([id])=>id==='2')[1]
  assert.doesNotMatch(getLabel(first),/القرارات/)
  assert.match(getLabel(first),/المهام/)
  const one=boardFor(...focus('delegate'),study,['growth','6'])
  assert.deepEqual(one.cards.map(c=>c.id),['admin'])
  const both=boardFor(...focus('delegate'),study,['growth','2'])
  assert.equal(both.counts.risk,2)
  assert.doesNotMatch(area(both,'future').items[0].label,/القرارات/)
  const task=visit(...focus('continuity'),study,['continuity/continuityQ','3'])
  assert.match(getLabel(task),/مهام أخرى/)
  const deferred=visit(['start','focus'],['menu',['delegate','source'],{parked:['delegate']}],study)
  assert.equal(getLabel(deferred),data.qs.growth.a.find(([id])=>id==='2')[1])
})

test('تختار الخطوة التالية سؤالًا محددًا من أقرب مشكلة ثم من الخطر عند غياب مشكلة',()=>{
  const question=p=>p.html.match(/<section class="next-step">([\s\S]*?)<\/section>/)[1]
  const pair=page()
  pair.answer('focus');pair.answer('source','lateTask');pair.answer('study');pair.answer('6');pair.answer('none');pair.answer('6')
  assert.ok(question(pair).includes(data.checks.lateTask))
  assert.ok(!question(pair).includes(data.checks.source))
  const single=page()
  for(const v of ['focus','source','study','6'])single.answer(v)
  assert.ok(question(single).includes(data.checks.source))
  assert.ok(!question(single).includes('في أحد المحاور'))
  const future=page()
  for(const v of ['general','1','1','7','5'])future.answer(v)
  assert.match(question(future),/خطوات|زميل|تعليمات/)
  const options=page()
  for(const v of ['general','1','1'])options.answer(v)
  options.click('all-strengths');options.answer('hr');options.answer('6')
  assert.match(question(options),/الموظّف|المتطوّع/)
  assert.doesNotMatch(question(options),/مشكلة قائمة|تشخيصًا/)
})

test('إضافة محور بعد تحديد موقف تحفظ الموقف القديم وإجاباته ولا تعرضه من جديد',()=>{
  const p=page()
  for(const id of ['general','1','1','10','6'])p.answer(id)
  p.click('expand-summary');p.answer('uncertain');p.choose('delivery');p.click('continue-study');p.answer('none')
  assert.match(p.html,/axis-card signal-issue" data-action="open-card" data-id="client"/)
  p.click('expand-summary','client')
  assert.doesNotMatch(p.html,/data-action="toggle-opt" data-id="delivery"/)
  p.click('back')
  assert.doesNotMatch(p.html,/data-action="toggle-opt" data-id="uncertain"/)
  p.axis('client');p.axis('flow');p.answer();p.answer('lateTask')
  assert.match(p.html,/الأثر الإضافي/)
  p.answer('none')
  for(const key of ['client','flow'])assert.ok(p.html.includes('axis-card signal-issue" data-action="open-card" data-id="'+key+'"'))
  assert.equal(p.html.split(data.qs.effects.t).length-1,1)
})

test('تجاوز المحور الوحيد المفتوح من الخلاصة يعيدها دون سؤال أو خسارة الإجابات',()=>{
  const p=page()
  for(const id of ['general','1','1','10','6'])p.answer(id)
  const base=p.html
  p.click('expand-summary','hr');p.click('skip-axis')
  assert.equal(p.html,base)
  p.click('expand-summary','flow');p.choose('lateTask');p.click('continue-study');p.answer('none')
  const original=p.html
  p.click('expand-summary','hr');p.click('skip-axis')
  assert.equal(p.html,original)
  p.click('expand-summary','money');p.click('back');p.click('back')
  assert.equal(p.html,original)
})

test('إضافة خطر فقط لا تعيد سؤال الأثر أو المسؤوليات، وإضافة صعوبة تغيّر سياقه',()=>{
  const p=page()
  for(const id of ['general','1','1','2','6'])p.answer(id)
  p.click('expand-summary','flow');p.choose('lateTask');p.click('continue-study')
  p.answer('quality');p.answer('3')
  assert.ok(p.html.includes(data.qs.effects.a.find(([v])=>v==='quality')[1]))
  p.click('expand-summary','money');p.answer('source')
  assert.match(p.html,/خلاصة إجاباتكم/)
  assert.ok(p.html.includes(data.qs.effects.a.find(([v])=>v==='quality')[1]))
  assert.match(p.html,/axis-card signal-risk" data-action="open-card" data-id="money"/)
  p.click('expand-summary','client');p.answer('delivery')
  assert.match(p.html,/الأثر الإضافي/)
  p.answer('none');p.answer('6')
  assert.match(p.html,/خلاصة إجاباتكم/)
  assert.equal((p.html.match(/ما الأثر الإضافي/g)||[]).length,1)
  assert.equal((p.html.match(/أيّ العبارات التالية تصف طريقة العمل/g)||[]).length,1)
  assert.ok(!p.html.includes(data.qs.effects.a.find(([v])=>v==='quality')[1]))
})

test('تعديل جانب قوة لا يعيد فتح المحاور أو حذف ما أُضيف من الخلاصة',()=>{
  const p=page()
  for(const v of ['general','1','1','10','6'])p.answer(v)
  p.click('expand-summary','hr');p.answer('vol');p.answer('study');p.answer('7')
  p.click('expand-summary','flow');p.answer('lateTask');p.answer('none')
  p.click('edit-answer','3');p.answer('2')
  assert.match(p.html,/خلاصة إجاباتكم/)
  for(const [id,color] of [['flow','issue'],['hr','risk'],['people','good']]){
    assert.ok(p.html.includes('axis-card signal-'+color+'" data-action="open-card" data-id="'+id+'"'))
  }
  p.click('edit-answer','3');p.answer('10')
  assert.ok(p.html.includes(data.qs.roles.t))
  p.answer('7')
  assert.match(p.html,/خلاصة إجاباتكم/)
  assert.equal(p.html.split(data.qs.volQ.t).length-1,1)
})

test('تعديل وصف موقف يحفظ الأسئلة التابعة والمحاور التي أضيفت بعده',()=>{
  const p=page()
  for(const v of ['general','1','1','10','6'])p.answer(v)
  p.click('expand-summary');p.answer('uncertain');p.choose('other')
  p.type('وصف أول');p.answer();p.answer('study')
  p.click('expand-summary','hr');p.answer('vol');p.answer('study');p.answer('7')
  p.click('edit-answer','5');p.type('وصف أوضح');p.answer()
  assert.match(p.html,/خلاصة إجاباتكم/)
  assert.ok(!p.html.includes('وصف أول'))
  assert.ok(p.html.includes('وصف أوضح'))
  assert.match(p.html,/axis-card signal-risk" data-action="open-card" data-id="hr"/)
})

test('تظهر الإشارات الأخرى بمعناها، وينتقل سؤال البداية إلى المحور المفتوح مرة واحدة',()=>{
  const p=page()
  for(const v of ['general','1','1'])p.answer(v)
  p.click('all-strengths');p.answer();p.answer('6')
  p.click('expand-summary','flow');p.choose('lateTask');p.click('continue-study');p.answer('none')
  assert.match(p.html,/aria-label="وفي المحور أيضًا يسير جيدًا"/)
  assert.match(p.html,/mini-signal signal-good/)
  p.click('open-card','flow')
  assert.equal(p.html.split(data.checks.lateTask).length-1,1)
  assert.match(p.html,/الخطوة التالية/)
  p.click('close-card','flow')
  assert.match(p.html,/class="next-step"/)
  assert.match(p.html,/class="check-question no-print"/)
})

test('يراعي البحث كلمات الزائر الدارجة وحدود الكلمات العربية ويقترح ولا يقرّر عنه',()=>{
  const samples=[
    ['جودة العمل','performance'],['جودة الخدمة','fit'],['تتكرّر نفس الأخطاء','repeat'],
    ['عدم وضوح المسؤوليات','ownership'],['مدة الانتظار','approval'],['ما نعرف مين المسؤول','ownership'],['ما أعرف من يوافق','approval'],['تأخر رد المدير','approval'],
    ['المهام تتأخر','lateTask'],['المهام المتأخرة','lateTask'],['كل شي عند المدير','delegate'],
    ['ما عندنا بديل','continuity'],['تَعَطّلت المعاملات','track'],['طلبات معلقة','track'],
    ['توزيع الشغل','set_time'],['زيادة الضغط','set_time'],['الاحتراق الوظيفي','set_time'],
    ['قلة المتطوعين','vol'],['الدوران الوظيفي','keep'],['نخاف نخسر موظفين','retentionRisk'],
    ['الربحية','decline'],['إيرادات','decline'],['مستحقات متأخرة','pay'],['سداد الديون','pay'],
    ['المعلومات متضاربة','info'],['الوثائق','info'],['نخاف فقدان العملاء','confidence']
  ]
  for(const [term,key] of samples){
    const hits=flow.findTopics(data.qs.menu,term)
    assert.ok(hits.slice(0,3).some(x=>x.id===key),term+' ➜ '+hits.map(m=>m.id))
  }
  assert.ok(!flow.findTopics(data.qs.menu,'جودة العمل').some(x=>['facility','fit'].includes(x.id)))
  assert.ok(flow.findTopics(data.qs.menu,'المتطوّ').some(x=>x.id==='vol'))
  assert.ok(!flow.findTopics(data.qs.menu,'وقت الانتظار').some(x=>x.id==='buy'))
  const p=page();p.answer('focus');p.search('المهام تتأخر')
  assert.ok(p.html.includes('data-id="lateTask" aria-pressed="false"'))
  assert.ok(p.html.includes('data-action="submit" disabled'))
})

test('تقييم جانب واحد بعد تعذّر التقييم العام لا يحوّل البقية إلى فرص تحسين',()=>{
  const p=page()
  for(const id of ['general','4','4'])p.answer(id)
  p.choose('7')
  assert.equal((p.html.match(/data-action="skip-strength" data-id="[^"]+" aria-pressed="true"/g)||[]).length,9)
  p.answer('2');p.answer('7')
  assert.equal((p.html.match(/axis-card signal-unknown/g)||[]).length,8)
  assert.equal((p.html.match(/axis-card signal-good/g)||[]).length,1)
  assert.doesNotMatch(p.html,/axis-card signal-improve/)
  p.click('edit-answer','3');p.click('skip-strength','5');p.answer()
  assert.match(p.html,/axis-card signal-improve" data-action="open-card" data-id="money"/)
})

test('التجاوز بعد تحديد الحاجة إلى الاهتمام لا يلغي الإجابة في الجوانب الباقية',()=>{
  const p=page()
  for(const id of ['general','4','4'])p.answer(id)
  p.choose('none');p.click('skip-strength','hr')
  assert.match(p.html,/data-action="toggle-opt" data-id="none" aria-pressed="true"/)
  p.answer();p.answer('6')
  p.click('edit-answer','2');p.answer('1')
  assert.match(p.html,/خلاصة إجاباتكم/)
  assert.equal((p.html.match(/axis-card signal-improve/g)||[]).length,8)
  assert.match(p.html,/axis-card signal-unknown" data-action="open-card" data-id="hr"/)
})

test('يمكن وصف قوة أخرى مع استثناء الجوانب التسعة ولا يضيع الوصف بتجاوز الأخير',()=>{
  const p=page()
  for(const id of ['general','4','4'])p.answer(id)
  p.choose('6');p.type('نشارك نتائج تجاربنا بانتظام')
  for(const [id] of data.strengthAreas)p.click('skip-strength',id)
  assert.match(p.html,/data-action="toggle-opt" data-id="6" aria-pressed="true"/)
  p.answer();p.answer('6')
  assert.match(p.html,/نشارك نتائج تجاربنا بانتظام/)
  assert.equal((p.html.match(/axis-card signal-unknown/g)||[]).length,9)
  assert.equal((p.html.match(/axis-card signal-good/g)||[]).length,1)
})
