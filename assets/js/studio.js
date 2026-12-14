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
  ['Production orders','Check which orders are ready for assembly and which need parts. Select a stage to view the next action.',[
    ['Materials','Order #201 · Awaiting parts','12 bearings due on Monday'],
    ['Assembly','Order #202 · In progress','8 of 12 assemblies complete'],
    ['Dispatch','Order #203 · Ready to ship','Inspection complete · 10 units packed']]]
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
function refresh(){
  form.querySelector('output').textContent='';
  form.querySelector('output').removeAttribute('style');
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
let submissionId;
form.onsubmit=async event=>{
  event.preventDefault();
  const button=form.querySelector('button[type="submit"]');
  if(button.disabled||!form.reportValidity())return;
  const status=form.querySelector('output');
  button.disabled=true;
  button.textContent='Sending…';
  status.removeAttribute('style');
  status.textContent='Sending your enquiry…';
  try{
    if(!submissionId)submissionId=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
    const data=new URLSearchParams(new FormData(form));
    data.set('submissionId',submissionId);
    const response=await fetch(form.action,{method:'POST',body:data,redirect:'error',headers:{Accept:'application/json','X-VHGT-Form':'enquiry'}});
    const contentType=response.headers.get('content-type')||'';
    if(!contentType.includes('application/json'))throw new Error('Unexpected response');
    const result=await response.json();
    if(!response.ok||result.ok!==true){
      status.textContent=typeof result.message==='string'&&result.message?result.message:'We could not send your enquiry. Please try again or email info@vhglobaltech.com.';
      return;
    }
    submissionId=null;
    form.reset();
    refresh();
    status.textContent='Thank you! Your enquiry has been submitted. We’ll be in touch.';
    status.style.cssText='display:block;background:#e7f6ed;color:#155c37;border:1px solid #94d5ac;border-radius:8px;padding:16px;font-weight:800;margin-top:16px';
    status.focus();
  }catch(error){
    status.textContent='We could not send your enquiry. Please try again or email info@vhglobaltech.com.';
  }finally{
    button.disabled=false;
    const arrow=document.createElement('span');
    arrow.textContent='↗';
    button.replaceChildren('Submit enquiry ',arrow);
  }
};
