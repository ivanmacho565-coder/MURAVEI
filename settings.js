(()=>{
async function load(){
 let settings={phone:'',email:'',hours:'Пн–Пт 09:00–19:00 · Сб 09:00–17:00 · Вс выходной',city:''};
 try {const r=await fetch('/.netlify/functions/settings',{cache:'no-store'});if(r.ok){const j=await r.json();return {...settings,...j.settings}}}catch{}
 try {const r=await fetch('site-settings.json',{cache:'no-store'});if(r.ok)settings={...settings,...await r.json()}}catch{}
 return settings;
}
function apply(s){
 const name=s.shopName||'Климат Маркет';
 document.querySelectorAll('.brand').forEach(el=>{const b=document.createElement('b');b.textContent=name;el.replaceChildren();if(/^https:\/\//i.test(s.logoUrl||'')){const img=document.createElement('img');img.src=s.logoUrl;img.alt='';img.className='custom-logo';el.append(img)}el.append(b)});
 if(/^#[0-9a-f]{6}$/i.test(s.accent||''))document.documentElement.style.setProperty('--accent',s.accent);
 document.title=document.title.replace(/КЛИМАТ МАРКЕТ/gi,name);

 document.querySelectorAll('[data-contact="phone"]').forEach(el=>{let x=String(s.phone||'').trim();el.textContent=x||'Телефон уточняется';if(el.tagName==='A'){el.style.display=x?'':'none';if(x)el.href='tel:'+x.replace(/[^+\d]/g,'');else el.removeAttribute('href')}});
 document.querySelectorAll('[data-contact="email"]').forEach(el=>{let x=String(s.email||'').trim();el.textContent=x||'Почта уточняется';if(el.tagName==='A'){el.style.display=x?'':'none';if(x)el.href='mailto:'+x;else el.removeAttribute('href')}});
 document.querySelectorAll('[data-contact="hours"]').forEach(el=>{el.textContent=s.hours||'Пн–Пт 09:00–19:00 · Сб 09:00–17:00 · Вс выходной'});
}
window.MSettings={load,apply};document.addEventListener('DOMContentLoaded',async()=>apply(await load()));
})();
