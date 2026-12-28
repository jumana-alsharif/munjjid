// The dashboard describes answers. Eligibility for a service is a separate decision.
(function(){
'use strict';
const D=globalThis.ASSESSMENT_DATA;
const statuses={
  issue:{title:'مشكلة قائمة',definition:'وصفتم صعوبة تحدث الآن أو حدثت بالفعل.'},
  risk:{title:'خطر محتمل',definition:'عامل خطر يصف وضعًا قائمًا قد يعرّض العمل للتعثّر. وقد تذكرون تخوّفًا من المستقبل دون تحديد العامل بعد.'},
  improve:{title:'فرصة تحسين',definition:'جانب ترغبون في تطويره أو تركتموه بلا علامة في سؤال نقاط القوة.'},
  good:{title:'يسير جيدًا',definition:'وصفتم جانبًا يسير جيدًا أو هدفًا تحقّق.'},
  unknown:{title:'غير مُقيّم',definition:'تجاوزتم الجانب أو لم تتوفّر معلومات كافية لتحديد حالته.'}
};
const order=Object.keys(statuses);
const special={
  workCrowd:'people',broadLeave:'future',roleSignal:'flow',grew:'future',
  problemSignal:'misc',unknownState:'misc'
};
const areaFor=x=>special[x.key]||D.inventory[x.source||x.key]?.cat||'misc';

function indications(x){
 const key=x.source||x.key;
 const answer=(q,...ids)=>x.answers.some(h=>h.key===q&&h.answer.some(id=>ids.includes(id)));
 const part=id=>x.source?x.key===key+'.'+id:answer(key,id);
 const riskAndIssue=(now,risk)=>[...(now?['issue']:[]),...(risk?['risk']:[])];
 if(['later','out','none'].includes(x.state))return ['unknown'];
 if(key==='unknownState'||key==='problemSignal')return ['unknown'];
 if(key==='set_change'){
   if(part('grow')||part('stuck'))return ['issue'];
   if(['expand','plan','improve','measure'].some(part))return ['improve'];
   return ['unknown'];
 }
 if(key==='set_safe'){
   if(part('follow'))return ['issue'];
   if(part('prep')||part('report'))return ['improve'];
   return ['unknown'];
 }
 if(key==='set_trust'&&part('speak'))return ['improve'];
 if(key==='continuity'){
   const flags=riskAndIssue(answer('continuityQ','1','2'),answer('continuityQ','3','4','5','6'));
   return flags.length?flags:['unknown'];
 }
 if(key==='vol'){
   const flags=riskAndIssue(answer('volQ','1','2','3','4','5','6','schedule'),answer('volQ','7'));
   return flags.length?flags:['unknown'];
 }
 if(key==='confidence'){
   const flags=riskAndIssue(answer('trustQ','1'),answer('trustQ','2','3'));
   return flags.length?flags:['unknown'];
 }
 if(key==='privacy'){
   // A suspected incident is not a confirmed incident. The safety warning stays visible.
   return answer('privacyQ','1')?['improve']:['unknown'];
 }
 if(key==='risk'||key==='extra'&&x.mode==='risk'){
   return answer('risk','1','2','3','4','5')?['risk']:['unknown'];
 }
 if(key==='extra'&&x.mode==='improve')return ['improve'];
 if(key==='retentionRisk'&&answer('retentionQ','4'))return ['unknown'];
 if(key==='approval'&&answer('refer','1','5','6'))return ['unknown'];
 if(key==='external')return answer('externalQ','1','2','3')?['improve']:['unknown'];
 if(key==='priority'&&x.condition==='priority'&&x.state==='ask')return ['unknown'];
 if(key==='fit'&&answer('fitQ','5'))return ['unknown'];
 if(x.mode==='now')return ['issue'];
 if(x.mode==='risk')return ['risk'];
 if(x.mode==='improve'&&x.state!=='ask')return ['improve'];
 return ['unknown'];
}

// Describe a possible consequence separately from the observation that prompted it.
function exposure(x){
 const signs=[],effects=[];
 let kind='factor';
 const has=(q,id)=>x.answers.some(h=>h.key===q&&h.answer.includes(id));
 function include(q,id,consequence){
   const entry=x.answers.find(h=>h.key===q&&h.answer.includes(id));
   if(!entry)return;
   signs.push(entry.labels[entry.answer.indexOf(id)]);
   effects.push(consequence);
 }
 if(x.key==='continuity'||x.key==='risk'||x.key==='extra'){
   const absence='عند غياب مَن يتولّى المهمة، قد يتأخّر العمل أو يتوقّف.';
   const supply='إذا انقطع التوريد، قد يتعذّر إكمال الطلبات التي تعتمد عليه.';
   include('continuityQ','3',absence);
   include('continuityQ','4','قد يحتاج البديل إلى وقت أطول من المتاح لإنجاز العمل.');
   include('continuityQ','5','إذا توقّف النظام، قد تتعطّل المهام التي تعتمد عليه.');
   include('continuityQ','6',supply);
   include('risk','1',absence);
   include('risk','2',supply);
   include('risk','3','قد تتأخّر الطلبات إذا زاد حجم العمل على الوقت المتاح.');
   include('risk','4','قد يتعذّر تطبيق المتطلّب الجديد في موعده إذا بقيت الإجراءات كما هي.');
   if(!effects.length)kind='concern';
 }else if(x.key==='vol'){
   kind='concern';
   include('volQ','7','قد تبقى مهام بلا تغطية إذا لم يكتمل العدد المطلوب.');
 }else if(x.key==='confidence'){
   kind='concern';
   include('trustQ','2','تغيّر التعامل وحده لا يثبت تراجع الثقة.');
   include('trustQ','3','لم نعتبر هذا التخوّف دليلًا على أن الثقة تراجعت.');
 }else{
   const consequences={
    delegate:'عند غياب صاحب القرار أو انشغاله، قد تتراكم القرارات بانتظاره.',
    source:'إذا انخفض دخل هذا المصدر، قد تتأثّر الأعمال التي تعتمد عليه.',
    capacity:'إذا زادت الطلبات، قد لا يتّسع وقت الفريق لإنجازها في مواعيدها.',
    cash:'قد يتأخّر الوفاء بالالتزامات إذا لم يتوفّر المبلغ في موعده.',
    fund:'قد تتأثّر الأنشطة المرتبطة بالتمويل إذا لم يتجدّد.',
    retentionRisk:'قد يصعب استمرار بعض المهام إذا غادر من يتولّاها.'
   };
   if(['cash','fund'].includes(x.key)||x.key==='retentionRisk'&&!has('retentionQ','1'))kind='concern';
   if(consequences[x.key])effects.push(consequences[x.key]);
 }
 return {kind,signs,consequence:[...new Set(effects)].join(' ')};
}

// A prompt is a starting point for discussion, not a priority score.
const prompts={
 res:'في آخر عمل أنجزتموه، ما الذي وافق مستوى الجودة المطلوب وما الذي احتاج تعديلًا؟',
 admin:'في آخر قرار اتّخذتموه، كيف عرف الفريق مَن سيتابع تنفيذه ومتى؟',
 flow:'في مهمة مشتركة، هل يعرف كل مشارك ما عليه وما الذي ينتظره من زملائه؟',
 people:'متى احتاج أحدكم إلى مساعدة زميل مؤخرًا، وكيف حصل عليها؟',
 hr:'عند بدء أول مهمة، كيف يعرف الموظّف أو المتطوّع الجديد ما المطلوب ومَن يساعده؟',
 client:'في آخر طلب، كيف عرف العميل أو المستفيد الخطوة التالية وموعد الردّ؟',
 money:'أيّ مورد تحتاجونه لاستمرار العمل، وكيف تتأكّدون من توفّره في موعده؟',
 data:'حين يحتاج الفريق إلى معلومة، كيف يجد آخر نسخة معتمدة منها؟',
 future:'عند غياب مَن يتولّى مهمة أساسية، كيف يعرف زميله ما بقي منها؟'
};
function suggestion(cards){
 // Prefer what the visitor described over what was inferred from an unmarked box.
 for(const status of ['issue','risk','improve']){
   const choices=cards.filter(c=>c.status===status).flatMap(card=>
     card.items.filter(item=>item.flags[0]===status).map(item=>({
       id:card.id,question:item.row?.check||item.prompt,aspect:item.aspect,fromTopic:!!item.row
     })).filter(item=>item.question));
   const first=choices.find(item=>!item.aspect)||choices[0];
   if(first)return first;
 }
}
function build(model,summary=globalThis.MunjidFlow.summary(model)){
 const byArea=new Map(),names=new Map(D.cats.map(([id,name])=>[id,name]));
 const area=id=>{
   if(!byArea.has(id))byArea.set(id,{id,title:names.get(id)||'موضوع آخر',items:[],flags:[]});
   return byArea.get(id);
 };
 function add(id,flags,item){
   const card=area(id);
   card.items.push({...item,flags});
   for(const flag of flags)if(!card.flags.includes(flag))card.flags.push(flag);
 }
 // A single topic may contain an observed difficulty and a separate future risk.
 const issues=new Map(model.issues.map(x=>[x.key,x]));
 for(const row of summary.listed){
   const x=issues.get(row.key);
   const flags=indications(x);
   const risk=flags.includes('risk')?exposure(x):undefined;
   add(areaFor(x),flags,{row,risk});
 }
 const strengths=summary.strengths;
 if(strengths){
   const stated=model.hist.some(h=>h.key==='strength'&&h.answer.includes('none'));
   for(const flag of ['good','improve','unknown']){
     for(const {cat,label} of strengths[flag]){
       const explanation=flag==='improve'&&!stated?'تركتم هذا الجانب دون علامة في سؤال نقاط القوة.':undefined;
       add(cat,[flag],{label,explanation,aspect:true,prompt:flag==='improve'?prompts[cat]:undefined});
     }
   }
   const other=model.hist.find(h=>h.key==='strength'&&h.answer.includes('6'))?.text;
   if(other)add('misc',['good'],{label:other});
 }
 const context=[];
 const goals=model.hist.find(h=>h.key==='goals')?.answer[0];
 const progress=model.hist.find(h=>h.key==='goalCheck')?.answer[0];
 // A goal and the quality of the outcome measure different things. Neither
 // a missing measurement nor an unmarked option is evidence of a current problem.
 if(goals==='1')add('res',['good'],{label:'حقّقتم أهداف الفترة بالكامل.'});
 if(['2','3'].includes(goals)&&!model.selected.includes('miss')){
   add('res',['improve'],{label:goals==='2'?'حقّقتم بعض أهداف الفترة.':'لم تتحقّق أهداف الفترة التي راجعتموها.',
     prompt:'اختاروا هدفًا لم يتحقّق. ما الفرق بين ما خطّطتم له وما أنجزتموه؟'});
 }
 if(progress==='3'&&!model.selected.includes('measure')){
   add('res',['improve'],{label:'لم تتّضح لكم طريقة متابعة التقدّم.',prompt:'ما النتيجة التي تريدون متابعتها، وما الذي سيبيّن لكم أنكم اقتربتم منها؟'});
 }
 for(const info of model.goals||[])context.push(info.title+' · '+info.label);
 const growth=model.hist.find(h=>h.key==='growth');
 if(growth)for(const [i,id] of growth.answer.entries()){
   const label=growth.labels[i];
   if(!model.context.includes(label)||id==='6')continue;
   if(id==='2'||id==='5'){
     add('future',['risk'],{label,
       explanation:id==='2'?'قد يتعثّر العمل عند غياب هذا الشخص.':'قد يصعب على زميل آخر متابعة العمل عند الحاجة.',
       prompt:id==='2'?'إذا غاب هذا الشخص غدًا، فأيّ عمل قد يتوقّف ومَن يستطيع متابعته؟':'لو تولّى زميل آخر المهمة غدًا، فأيّ خطوة قد يصعب عليه فهمها؟'});
   }else context.push(id==='7'?'لم تتّضح طريقة العمل الحالية.':label);
 }
 const cards=[...byArea.values()];
 for(const card of cards){
   card.flags.sort((a,b)=>order.indexOf(a)-order.indexOf(b));
   card.status=card.flags[0];
   card.items.sort((a,b)=>order.indexOf(a.flags[0])-order.indexOf(b.flags[0]));
 }
 const position=id=>id==='misc'?D.cats.length:D.generalAnchor.indexOf(id);
 cards.sort((a,b)=>order.indexOf(a.status)-order.indexOf(b.status)||position(a.id)-position(b.id));
 const counts=Object.fromEntries(order.map(id=>[id,cards.filter(card=>card.status===id).length]));
 return {cards,counts,context,suggestion:suggestion(cards)};
}
globalThis.MunjidResults={statuses,build};
})();
