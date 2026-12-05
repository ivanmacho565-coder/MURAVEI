/* Безопасность: пароль и права проверяются только на Netlify Functions.
   Нет fallback админа через localStorage, нет логина в коде. */
let products=[],orders=[],settings={},editingId=null,loginInProgress=false;
const el=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('ru-RU').format(Number(n)||0)+' ₽';
async function request(path,options={}){
  const res=await fetch('/.netlify/functions/'+path,{credentials:'same-origin',cache:'no-store',...options});
  let data={};try{data=await res.json()}catch{}
  if(!res.ok){if(res.status===401&&path!=='auth'&&el('adminPanel')&&!el('adminPanel').hidden){showLogin('Сессия закончилась. Войдите заново.')}throw Error(data.error||'HTTP '+res.status)}
  return data;
}
function jsonMethod(method,body){return {method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}}
function flash(message,kind='success'){const a=el('adminAlert');a.textContent=message;a.className='admin-alert '+kind;a.hidden=false;clearTimeout(flash.t);flash.t=setTimeout(()=>{a.hidden=true},5500)}
function showLogin(message=''){el('loginScreen').hidden=false;el('adminPanel').hidden=true;if(message)el('loginMessage').textContent=message;}
async function showAdmin(){el('loginScreen').hidden=true;el('adminPanel').hidden=false;await Promise.all([refreshProducts(),refreshOrders(),refreshSettings(),checkAI()]);renderStats()}
async function status(){try{const s=await request('auth');if(!s.ready){showLogin('Сначала настройте ADMIN_PASSWORD и SESSION_SECRET в Netlify — инструкция в README.');return}if(s.authenticated)await showAdmin();else showLogin()}catch{showLogin('Серверные функции пока недоступны. Для рабочей админки разверните проект через Git в Netlify.')}}
async function doLogin(e){if(e)e.preventDefault();if(loginInProgress)return;loginInProgress=true;el('loginButton').disabled=true;el('loginMessage').textContent='Проверяем данные…';try{await request('auth',jsonMethod('POST',{username:el('loginUser').value,password:el('loginPass').value}));el('loginPass').value='';el('loginMessage').textContent='';await showAdmin()}catch(e){el('loginMessage').textContent=e.message}finally{loginInProgress=false;el('loginButton').disabled=false}}
async function doLogout(){try{await request('auth',{method:'DELETE'})}catch{}showLogin();el('loginPass').value=''}
const titles={dashboard:'Обзор магазина',products:'Управление товарами',orders:'Заказы покупателей',settings:'Контакты магазина',ai:'Муравей AI'};
function switchTab(tab){document.querySelectorAll('.side-nav button').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));document.querySelectorAll('.tab-page').forEach(x=>x.classList.toggle('active',x.id==='tab'+tab[0].toUpperCase()+tab.slice(1)));el('pageTitle').textContent=titles[tab]||'КЛИМАТ МАРКЕТ';window.scrollTo({top:0,behavior:'smooth'});if(tab==='orders')refreshOrders()}
function renderStats(){el('statProducts').textContent=products.length;el('statSeries').textContent=new Set(products.map(p=>p.brand+'||'+p.series)).size;el('statOrders').textContent=orders.filter(o=>o.status==='Новый').length;el('navOrderCount').textContent=orders.filter(o=>o.status==='Новый').length;el('sidebarStatus').textContent='● Подключено к серверу';}
async function refreshProducts(){try{const data=await request('catalog');products=data.products||[];renderProducts();renderStats()}catch(e){el('prodList').innerHTML='<p class="error">'+esc(e.message)+'</p>'}}
function renderProducts(){const q=el('prodSearch').value.toLowerCase().trim(),found=products.filter(p=>(p.brand+' '+p.name+' '+(p.series||'')).toLowerCase().includes(q));el('prodCount').textContent=products.length;el('prodList').innerHTML=found.map(p=>`<div class="prod-row"><img src="${esc(p.image||'')}" alt="Фото"><div class="prod-info"><strong>${esc(p.brand)} ${esc(p.name)}</strong><small>${esc(p.series||'')} · ${Number(p.price)>0?money(p.price):'Цена уточняется'} · ${p.stock==null?'Наличие неизвестно':Math.max(0,Number(p.stock))+' шт.'}</small></div><div class="prod-actions"><a target="_blank" rel="noopener" href="product.html?id=${encodeURIComponent(p.id)}">Открыть</a><button onclick="editProduct('${esc(p.id)}')">Изменить</button><button class="danger" onclick="deleteProduct('${esc(p.id)}')">Удалить</button></div></div>`).join('')||'<p class="empty-state">Товары не найдены.</p>'}
function getDistinctBrands(){return [...new Set(products.map(p=>String(p.brand||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'))}
function updateProductChoices(){
 const brand=el('pBrand').value.trim().toLowerCase();
 el('brandOptions').replaceChildren(...getDistinctBrands().map(v=>new Option('',v)));
 const series=[...new Set(products.filter(x=>String(x.brand||'').toLowerCase()===brand).map(x=>String(x.series||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
 el('seriesOptions').replaceChildren(...series.map(v=>new Option('',v)));
 renderProductPreview();
}
const regularSpecFields=[['Тип','pType'],['Инвертор','pInverter'],['Гарантия','pWarranty'],['Мощность охлаждения','pCool'],['Мощность обогрева','pHeat'],['Уровень шума','pNoise']];
const presetSpecs=[['Цвет','pColor'],['Хладагент','pRefrigerant'],['Wi-Fi','pWifi'],['Класс энергоэффективности','pEfficiency'],['Режимы работы','pModes'],['Страна производства','pCountry']];
const baseSpecKeys=new Set([...regularSpecFields.map(([k])=>k),...presetSpecs.map(([k])=>k),'Бренд','Серия','Модель','Площадь помещения']);
const specSuggestions=['Размеры внутреннего блока','Размеры наружного блока','Вес внутреннего блока','Вес наружного блока','Потребляемая мощность','Производительность по воздуху','Диапазон рабочих температур','Управление со смартфона','Таймер','Фильтрация воздуха','Самоочистка','Ночной режим','Пульт управления','Длина трассы','Уровень шума наружного блока'];
function addSpecRow(key='',value=''){
 const wrap=document.createElement('div');wrap.className='spec-edit-row';
 const keyField=document.createElement('input');keyField.className='spec-key';keyField.placeholder='Название характеристики';keyField.setAttribute('list','specNameOptions');keyField.value=key;
 const valField=document.createElement('input');valField.className='spec-value';valField.placeholder='Значение';valField.value=value;
 const del=document.createElement('button');del.type='button';del.className='spec-remove';del.textContent='×';del.setAttribute('aria-label','Удалить характеристику');del.onclick=()=>wrap.remove();
 wrap.append(keyField,valField,del);el('customSpecRows').appendChild(wrap);
}
function clearSpecRows(){el('customSpecRows').replaceChildren()}
function initSpecDatalist(){const list=document.createElement('datalist');list.id='specNameOptions';list.replaceChildren(...specSuggestions.map(v=>new Option('',v)));document.body.appendChild(list)}

function setSelectValue(id,value){const field=el(id);if(![...field.options].some(x=>x.value===value)&&value){const opt=document.createElement('option');opt.value=value;opt.textContent=value;field.appendChild(opt)}field.value=value||field.options[0]?.value||''}
function fillProduct(p){
 el('pBrand').value=p.brand||'';el('pName').value=p.name||'';el('pSeries').value=p.series||'';setSelectValue('pArea',p.area||'');
 const specs=p.specs||{};setSelectValue('pType',specs['Тип']||'Настенная сплит-система');setSelectValue('pInverter',specs['Инвертор']||'Уточняется');
 el('pWarranty').value=specs['Гарантия']||'';el('pCool').value=specs['Мощность охлаждения']||'';el('pHeat').value=specs['Мощность обогрева']||'';el('pNoise').value=specs['Уровень шума']||'';
 el('pPrice').value=p.price??'';el('pOldPrice').value=p.oldPrice??'';el('pStock').value=p.stock??'';el('pBadge').value=p.badge||'';el('pImage').value=p.image||'';el('pImages').value=(p.images||[]).filter(x=>x!==p.image).join('\n');el('pDescription').value=p.description||'';
 for(const [key,id] of presetSpecs){if(id==='pCountry')el(id).value=specs[key]||'';else setSelectValue(id,specs[key]||'');}
 clearSpecRows();Object.entries(specs).filter(([k])=>!baseSpecKeys.has(k)).forEach(([k,v])=>addSpecRow(k,String(v??'')));
 updateProductChoices();renderProductPreview();
}
function editProduct(id){const p=products.find(x=>String(x.id)===String(id));if(!p)return;editingId=id;el('modalTitle').textContent='Редактировать товар';fillProduct(p);el('duplicateModelBtn').hidden=false;el('uploadStatus').textContent='Загрузка фото на сервер, если выберите файл.';el('prodModal').hidden=false}
function openProductModal(){editingId=null;el('modalTitle').textContent='Новый кондиционер';el('productForm').reset();el('pImages').value='';clearSpecRows();el('uploadStatus').textContent='Фото автоматически оптимизируются перед загрузкой на сервер.';el('duplicateModelBtn').hidden=true;updateProductChoices();el('prodModal').hidden=false}
function duplicateCurrentModel(){
 const source=editingId===null?null:products.find(x=>String(x.id)===String(editingId));if(!source)return;
 editingId=null;el('modalTitle').textContent='Новая модель серии '+source.brand+' '+(source.series||'');
 // Предзаполняем существующие параметры, но цену и остаток нужно подтвердить для новой модели.
 el('pName').value='';el('pPrice').value='';el('pOldPrice').value='';el('pStock').value='';el('pBadge').value='';
 el('duplicateModelBtn').hidden=true;el('pName').focus();renderProductPreview();
}
function renderProductPreview(){
 const target=el('productPreview');if(!target)return;
 const brand=el('pBrand').value.trim()||'Бренд',series=el('pSeries').value.trim()||'Новая серия',name=el('pName').value.trim()||'Новая модель';
 const group=products.filter(x=>x.brand.toLowerCase()===brand.toLowerCase()&&(x.series||'').toLowerCase()===series.toLowerCase());
 target.replaceChildren();const heading=document.createElement('strong');heading.textContent=`Предпросмотр: ${brand} · ${series}`;target.appendChild(heading);
 const text=document.createElement('p');text.textContent=`Модель: ${name}. ${group.length?`В этой серии уже ${group.length} моделей. Новая модель появится в той же карточке каталога.`:'Будет создана новая карточка серии в каталоге.'}`;target.appendChild(text);
}
function closeProductModal(){el('prodModal').hidden=true}
async function saveProduct(e){e.preventDefault();const btn=el('saveProductBtn');btn.disabled=true;try{
 const previous=products.find(x=>String(x.id)===String(editingId))||{};
 const specs={};
 for(const row of el('customSpecRows').querySelectorAll('.spec-edit-row')){
  const k=row.querySelector('.spec-key').value.trim(),v=row.querySelector('.spec-value').value.trim();
  if(k&&v&&!baseSpecKeys.has(k))specs[k]=v;
 }
 for(const [key,id] of presetSpecs){const v=el(id).value.trim();if(v)specs[key]=v;}
 for(const [key,id] of regularSpecFields){const v=el(id).value.trim();if(v)specs[key]=v;}
 specs['Бренд']=el('pBrand').value.trim();specs['Серия']=el('pSeries').value.trim();specs['Модель']=el('pName').value.trim();if(el('pArea').value)specs['Площадь помещения']=el('pArea').value;
 if(editingId===null&&products.some(x=>x.brand.toLowerCase()===specs['Бренд'].toLowerCase()&&x.name.toLowerCase()===specs['Модель'].toLowerCase()))throw Error('Такая модель этого бренда уже есть. Найдите её в списке и нажмите «Изменить».');
 const main=el('pImage').value.trim(),more=el('pImages').value.split('\n').map(x=>x.trim()).filter(Boolean);
 const p={...previous,id:editingId===null?Date.now():previous.id,brand:el('pBrand').value.trim(),name:el('pName').value.trim(),series:el('pSeries').value.trim(),area:el('pArea').value.trim(),price:Number(el('pPrice').value)||0,oldPrice:el('pOldPrice').value===''?null:Number(el('pOldPrice').value),stock:el('pStock').value===''?null:Math.trunc(Number(el('pStock').value)),badge:el('pBadge').value.trim(),image:main,images:[main,...more.filter(x=>x!==main)].filter(Boolean),description:el('pDescription').value.trim(),specs};
 const next=products.filter(x=>String(x.id)!==String(p.id)).concat([p]);await request('catalog',jsonMethod('PUT',{products:next}));products=next;closeProductModal();renderProducts();renderStats();flash('Товар сохранён на сервере и доступен покупателям.')
 }catch(err){flash('Ошибка сохранения: '+err.message,'error')}finally{btn.disabled=false}}
async function deleteProduct(id){const p=products.find(x=>String(x.id)===String(id));if(!p||!confirm('Удалить '+p.brand+' '+p.name+' из каталога для всех покупателей?'))return;const next=products.filter(x=>String(x.id)!==String(id));try{await request('catalog',jsonMethod('PUT',{products:next}));products=next;renderProducts();renderStats();flash('Товар удалён')}catch(e){flash(e.message,'error')}}
function exportProducts(){const blob=new Blob([JSON.stringify(products,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='products-backup.json';a.click();URL.revokeObjectURL(url)}
async function uploadPhotos(e){const files=[...(e.target.files||[])];if(!files.length)return;const info=el('uploadStatus');let done=0;
 for(const file of files){try{info.textContent=`Загружаю ${done+1} из ${files.length}: ${file.name}…`;
   const data=await optimizePhoto(file);const result=await request('media',jsonMethod('POST',{mime:'image/webp',data}));
   const main=el('pImage');if(!main.value.trim())main.value=result.url;else el('pImages').value+=(el('pImages').value.trim()?'\n':'')+result.url;done++;
 }catch(err){flash('Не удалось загрузить фото '+file.name+': '+err.message,'error')}}info.textContent=`Фото загружено: ${done} из ${files.length}`;e.target.value='';}
async function optimizePhoto(file){if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error('Только JPG, PNG, WebP');const image=await createImageBitmap(file),scale=Math.min(1,1500/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close();return canvas.toDataURL('image/webp',.78)}
async function refreshOrders(){try{const data=await request('orders');orders=data.orders||[];renderOrders();renderStats()}catch(e){el('orderList').innerHTML='<p class="error">'+esc(e.message)+'</p>'}}
function renderOrders(){el('orderCount').textContent=orders.length;
 el('orderList').innerHTML=orders.length?orders.map(o=>`<article class="order-card"><div class="order-card-top"><span class="order-number">Заказ № ${esc(o.id.slice(0,8))}</span><span class="order-date">${new Date(o.createdAt).toLocaleString('ru-RU')}</span></div><div class="order-card-main"><div><h3>${esc(o.name)}</h3><a class="order-phone" href="tel:${esc(o.phone.replace(/[^+\d]/g,''))}">${esc(o.phone)}</a><p>${o.items?.length?o.items.map(x=>`${esc(x.name)} × ${Number(x.qty)}`).join('<br>'):esc(o.note||'Заявка')}</p>${o.note?'<small>Комментарий: '+esc(o.note)+'</small>':''}</div><div class="order-side"><strong>${money(o.total)}</strong><select aria-label="Статус заказа" onchange="setOrderStatus('${esc(o.key)}',this.value)">${['Новый','В работе','Завершён','Отменён'].map(s=>`<option value="${s}" ${s===o.status?'selected':''}>${s}</option>`).join('')}</select><button class="text-danger" onclick="deleteOrder('${esc(o.key)}')">Удалить данные заявки</button></div></div></article>`).join(''):'<p class="empty-state">Новых заявок пока нет. После заказа с сайта он появится здесь.</p>';
 el('recentOrders').innerHTML=orders.length?orders.slice(0,4).map(o=>`<div class="recent-item"><b>${esc(o.name)}</b><span>${money(o.total)} · ${esc(o.status)}</span></div>`).join(''):'<p class="empty-state">Заявок пока нет.</p>'}
async function setOrderStatus(key,status){try{await request('orders',jsonMethod('PATCH',{key,status}));const o=orders.find(x=>x.key===key);if(o)o.status=status;renderOrders();renderStats();flash('Статус обновлён')}catch(e){flash(e.message,'error');refreshOrders()}}
async function deleteOrder(key){if(!confirm('Безвозвратно удалить персональные данные этой заявки?'))return;try{await request('orders?key='+encodeURIComponent(key),{method:'DELETE'});orders=orders.filter(x=>x.key!==key);renderOrders();renderStats();flash('Заявка удалена')}catch(e){flash(e.message,'error')}}
async function refreshSettings(){try{const data=await request('settings');settings=data.settings||{};el('sName').value=settings.shopName||'Климат Маркет';el('sLogo').value=settings.logoUrl||'';el('sAccent').value=settings.accent||'#1769d2';el('sPhone').value=settings.phone||'';el('sEmail').value=settings.email||'';el('sHours').value=settings.hours||'';el('sCity').value=settings.city||''}catch(e){flash(e.message,'error')}}
async function saveSettings(e){e.preventDefault();const next={shopName:el('sName').value.trim(),logoUrl:el('sLogo').value.trim(),accent:el('sAccent').value,phone:el('sPhone').value.trim(),email:el('sEmail').value.trim(),hours:el('sHours').value.trim(),city:el('sCity').value.trim()};try{await request('settings',jsonMethod('PUT',next));settings=next;flash('Контакты опубликованы на сайте.')}catch(e){flash(e.message,'error')}}
async function checkAI(){try{const data=await request('ai');el('statAI').textContent=data.enabled?'Включён':'Ожидает';el('aiStatusTitle').textContent=data.enabled?'AI-помощник подключён':'ChatGPT пока не подключён';el('aiStatusInfo').textContent=data.enabled?'Чат использует серверный ключ OPENAI_API_KEY.':'Добавьте OPENAI_API_KEY в окружение Netlify и опубликуйте сайт заново.'}catch(e){el('statAI').textContent='Нет связи';el('aiStatusTitle').textContent='Функция AI пока недоступна';el('aiStatusInfo').textContent=e.message}}
initSpecDatalist();
['pBrand','pSeries','pName','pPrice','pImage'].forEach(id=>el(id).addEventListener('input',renderProductPreview));
el('loginForm').addEventListener('submit',doLogin);el('productForm').addEventListener('submit',saveProduct);el('settingsForm').addEventListener('submit',saveSettings);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!el('prodModal').hidden)closeProductModal()});
status();
