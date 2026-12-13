const examples = [
  ['Property availability','A sales team can check live inventory before arranging a visit. Filter these sample units by their current booking status.',[
    ['Available','3 homes open for visits','A-104, B-307 and C-204 · Schedule a viewing'],
    ['On hold','1 reservation pending','A-206 · Follow up before Friday'],
    ['Sold','2 completed sales','C-101 and B-403 · Handover details ready']]],
  ['Outpatient schedule','A receptionist can offer a time, confirm the department and check the room without calling each desk. Choose a session to preview the details.',[
    ['10:00 am','General medicine','10:00–10:20 am · Room 102'],
    ['12:30 pm','Ophthalmology','12:30–1:00 pm · Room 205'],
    ['4:00 pm','Physiotherapy','4:00–4:30 pm · Ground floor']]],
  ['Stock and replenishment','Catch shortages before the next busy shift. Compare the stock on the shelf with the minimum quantity for each item.',[
    ['Milk','Order 18 packs','12 in stock · Minimum 30 packs'],
    ['Rice','Stock level healthy','42 in stock · Minimum 25 bags'],
    ['Bread','Order 8 loaves','7 in stock · Minimum 15 loaves']]],
  ['Full stack classroom','A trainer can check the progress of a cohort, review assignments and see which students may need help before the next class.',[
    ['Lessons','18 of 24 learners finished','Module 3 · Building a registration form'],
    ['Submissions','15 projects submitted','12 reviewed · 3 awaiting feedback'],
    ['Next class','Connecting an API','Saturday at 10 am · Practice session']]]
];
const choices = document.querySelectorAll('.choices button');
function chooseExample(i){
  const [heading,description,options]=examples[i];
  choices.forEach((button,index)=>button.setAttribute('aria-pressed',index===i));
  document.querySelector('#context').textContent=description;
  document.querySelector('#title').textContent=heading;
  const filters=document.querySelector('#filters');
  filters.replaceChildren();
  for(const [name,total,detail] of options){
    const btn=document.createElement('button');
    btn.textContent=name;
    btn.onclick=()=>{
      for(const item of filters.children)item.setAttribute('aria-pressed',item===btn);
      const strong=document.createElement('strong');
      strong.textContent=total;
      document.querySelector('#result').replaceChildren(strong,detail);
    };
    filters.append(btn);
  }
  filters.firstChild.click();
  document.querySelector('.choices a').dataset.topic='Project – '+choices[i].textContent;
}
choices.forEach((button,index)=>button.onclick=()=>chooseExample(index));
chooseExample(0);
const form=document.querySelector('form');
const topic=form.elements.topic;
const contactTitle=document.querySelector('#contactHeading');
const hint=document.querySelector('#hint');
const defaults=[contactTitle.textContent,hint.textContent];
function refresh(){
  const demo=topic.value.startsWith('Free demo');
  const updates=topic.value.includes('updates');
  contactTitle.textContent=demo?'Request a free demo class.':updates?'Course and workshop updates':defaults[0];
  hint.textContent=demo?'Tell us what you want to learn and when you’re available. We’ll reply by email to arrange a time.':updates?'Ask to receive news about upcoming courses, workshops and career guidance by email.':defaults[1];
  form.querySelector('output').textContent='';
}
function addTopic(value){
  if(!Array.from(topic.options).some(o=>o.value===value))topic.add(new Option(value,value));
}
document.querySelectorAll('a[href="#contact"]').forEach(link=>{
  if(link.dataset.topic)addTopic(link.dataset.topic);
  link.addEventListener('click',()=>{
    topic.value=link.dataset.topic||'General enquiry';
    refresh();
  });
});
choices.forEach(item=>addTopic('Project – '+item.textContent));
topic.onchange=refresh;
form.onsubmit=event=>{
  event.preventDefault();
  if(!form.reportValidity()||form.elements.website.value)return;
  const data=new FormData(form);
  const body=['Hello VH Global Technologies,', '', 'Enquiry: '+topic.value, data.get('message'), '', data.get('name'),data.get('email'),data.get('mobile') ? 'Mobile: '+data.get('mobile') : ''].join('\n');
  form.querySelector('output').textContent='Please send the draft in your email app. If it did not open, email info@vhglobaltech.com directly.';
  window.location.href='mailto:info@vhglobaltech.com?subject='+encodeURIComponent(topic.value)+'&body='+encodeURIComponent(body);
};
