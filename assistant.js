/* Chat UI is functional; responses require OPENAI_API_KEY configured on Netlify. */
(()=>{
const panel=document.getElementById('aiPanel'),messages=document.getElementById('aiMessages'),input=document.getElementById('aiInput'),form=document.getElementById('aiForm'),choices=document.getElementById('aiChoices');
const history=[];let started=false,busy=false,enabled=false;
const note=document.querySelector('.ai-note');
function bubble(t,who='bot'){const n=document.createElement('div');n.className='ai-msg ai-'+who;n.textContent=t;messages.append(n);messages.scrollTop=messages.scrollHeight;return n}
async function status(){try{const r=await fetch('/.netlify/functions/ai');if(r.ok)enabled=!!(await r.json()).enabled}catch{}if(note)note.textContent=enabled?'Муравей AI · консультация по каталогу':'ChatGPT пока не подключён. Окно чата работает, администратору нужно добавить OPENAI_API_KEY в настройки Netlify.'}
window.aiToggle=()=>{panel.hidden=!panel.hidden;if(!panel.hidden){if(!started){started=true;bubble('Здравствуйте! 🐜 Я помощник магазина «КЛИМАТ МАРКЕТ». Расскажите, какой кондиционер ищете: площадь комнаты, бюджет, нужна ли установка?');status()}input.focus()}};
form.addEventListener('submit',async(e)=>{e.preventDefault();if(busy)return;const val=input.value.trim();if(!val)return;input.value='';bubble(val,'user');history.push({role:'user',content:val});busy=true;const wait=bubble('Печатает…');
try{const r=await fetch('/.netlify/functions/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:history.slice(-16)})});let j={};try{j=await r.json()}catch{};wait.remove();if(!r.ok){bubble(j.error||'AI временно недоступен.');history.pop();return}bubble(j.text);history.push({role:'assistant',content:j.text})}
catch{wait.remove();bubble('Не удалось связаться с помощником. Попробуйте позже.');history.pop()}
finally{busy=false;input.focus()}
});if(choices)choices.replaceChildren();status();
})();
