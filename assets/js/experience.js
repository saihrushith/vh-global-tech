(() => {
  const find = id => document.getElementById(id);
  const money = amount => 'â‚¹' + Math.round(amount).toLocaleString('en-IN');
  function calculate(){
    const spend=+find('budget').value, cpc=+find('click').value, percent=+find('rate').value;
    find('budgetVal').value=money(spend);
    find('clickVal').value=money(cpc);
    find('rateVal').value=percent+'%';
    find('visits').textContent=Math.round(spend/cpc).toLocaleString('en-IN');
    find('leads').textContent=Math.round(spend/cpc*percent/100).toLocaleString('en-IN');
    find('unit').textContent=money(cpc*100/percent);
  }
  document.querySelectorAll('.calculator input').forEach(el=>el.addEventListener('input',calculate));
  calculate();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if('IntersectionObserver' in window){
    const reveals=new IntersectionObserver(entries=>{
      const counts=new Map();
      entries.forEach(({target,isIntersecting})=>{
        if(!isIntersecting)return;
        const group=target.parentElement;
        const count=counts.get(group)||0;
        counts.set(group,count+1);
        if(!reduced.matches && target.getBoundingClientRect().top>innerHeight*.35){
          target.style.setProperty('--delay',Math.min(count,3)*60+'ms');
          target.classList.add('arrived');
        }
        reveals.unobserve(target);
      });
    },{rootMargin:'0px 0px -4% 0px'});
    document.querySelectorAll('.intro,.services article,.steps div,.showcase-heading,.showcase-copy,.showcase-visual,.mini-showcase,.channels,.calculator,.tool-grid article,.learn-heading,.learn-course,.phone,.milestones article,.learn-demo-panel,.founder figure,.founder>div,.partner-grid article,.learn-faq-intro,.learn-faq-list details,.contact>div,form').forEach(el=>reveals.observe(el));
  }
  const milestones=[...document.querySelectorAll('.milestones article')];
  const progress=document.querySelector('.read-progress');
  const status=document.querySelector('.phone-status');
  const symbol=document.querySelector('.event-art i');
  let active=-1,frame=0;
  function draw(){
    frame=0;
    const max=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    const current=Math.max(0,milestones.filter(el=>el.getBoundingClientRect().top<innerHeight*.55).length-1);
    progress.style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/max))+')';
    if(current!==active){
      active=current;
      milestones.forEach((el,i)=>el.classList.toggle('current',i===current));
      status.textContent=milestones[current].dataset.state;
      symbol.style.transform='rotate('+current*45+'deg)';
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  window.addEventListener('load',schedule);
  draw();
})();
