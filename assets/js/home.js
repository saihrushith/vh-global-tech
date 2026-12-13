const menu = document.querySelector('#toggle');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? '×' : '☰';
  document.querySelector('#navigation').classList.toggle('open', open);
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true'){setMenu(false);menu.focus();}
});
const links = [...document.querySelectorAll('#navigation a')];
function trackSection(){
 const active = links.filter(link => document.querySelector(link.hash)?.getBoundingClientRect().top <= 125).pop();
 links.forEach(link => link === active ? link.setAttribute('aria-current','location') : link.removeAttribute('aria-current'));
}
window.addEventListener('scroll',trackSection,{passive:true});
trackSection();
