let products=[],area='all',brandFilter='all',maxPrice=0,sortMode='popular',catalogGroups=[],selectedModels={};
window.products=products;
const money=n=>new Intl.NumberFormat('ru-RU').format(Number(n)||0)+' ₽';
const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stockLabel=p=>p.stock==null||p.stock===''?'Наличие уточняется':Number(p.stock)>0?'В наличии: '+Math.trunc(Number(p.stock))+' шт.':'Нет в наличии';
const canBuy=p=>Number(p.price)>0&&(p.stock==null||Number(p.stock)>0);
const areaRank = txt => { const m=String(txt||'').match(/(\d+)\s*м²/); return m?Number(m[1]):999; };
const groupKey = p => `${p.brand}||${p.series||p.name||'Серия'}`;
function goTop(event){if(event)event.preventDefault();history.replaceState(null,'',location.pathname+location.search);window.scrollTo({top:0,behavior:'smooth'});return false}
function go(id){if(id==='home'||id==='top'){goTop();return}document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'})}
function buildGroups(list){
  const map=new Map();
  list.forEach(p=>{
    const key=groupKey(p);
    if(!map.has(key))map.set(key,{key,gid:'g'+(map.size+1),brand:p.brand,series:p.series||p.name||'Серия',models:[],cover:p.image||p.images?.[0]||'',images:p.images||[]});
    map.get(key).models.push(p);
  });
  const order=['DAICOND||DAICOND','TCL||Gentel Literise','LANKORA||Настенная сплит-система','JAX||Tasmania','JAX||Настенная сплит-система','CENTEK||CT-65F','DANTEX||Настенная сплит-система','MITSUDAI||Sento','KALASHNIKOV||Patriot','KALASHNIKOV||Инвертор / стандарт'];
  const groups=[...map.values()].map(g=>{
    g.models.sort((a,b)=>Number(a.price||0)-Number(b.price||0)||String(a.name).localeCompare(String(b.name),'ru'));
    g.primary=g.models.find(canBuy)||g.models[0];
    g.minPrice=Math.min(...g.models.filter(x=>Number(x.price)>0).map(x=>Number(x.price)), Infinity);
    g.maxPrice=Math.max(...g.models.filter(x=>Number(x.price)>0).map(x=>Number(x.price)), 0);
    g.areaMin=Math.min(...g.models.map(x=>areaRank(x.area)));
    g.areaMax=Math.max(...g.models.map(x=>areaRank(x.area)).filter(x=>Number.isFinite(x)));
    g.modelNames=g.models.map(x=>x.name);
    g.cardImage=(window.MSeriesThumbs&&window.MSeriesThumbs[g.key])||(window.MSeriesCards&&window.MSeriesCards[g.key])||g.cover;
    return g;
  });
  groups.sort((a,b)=>{
    const ia=order.indexOf(a.key), ib=order.indexOf(b.key);
    return (ia===-1?999:ia)-(ib===-1?999:ib) || a.brand.localeCompare(b.brand,'ru');
  });
  return groups;
}
async function load(){try{products=await MCatalog.load();window.products=products;catalogGroups=buildGroups(products);const brandEl=document.getElementById('brandFilter');if(brandEl){const brands=[...new Set(products.map(x=>x.brand))].sort((a,b)=>a.localeCompare(b,'ru'));brandEl.innerHTML='<option value="all">Все бренды</option>'+brands.map(b=>`<option value="${escapeText(b)}">${escapeText(b)}</option>`).join('')}render()}catch(e){console.error('Ошибка каталога',e);document.getElementById('result').textContent='Не удалось загрузить товары';document.getElementById('products').innerHTML='<div class="catalog-error"><b>Каталог временно недоступен.</b><p>Проверьте наличие файла <code>products.json</code> при публикации сайта на Netlify.</p></div>'}update()}
function areaMatchGroup(g){if(area==='all')return true;return g.models.some(p=>{if(!p.area||p.area==='Уточняется')return false;const match=String(p.area).match(/(\d+)\s*м²/);const a=match?Number(match[1]):null;return area==='20'?a!==null&&a<=20:area==='25'?a!==null&&a>20&&a<=25:area==='35'?a!==null&&a>25&&a<=35:area==='50'?a!==null&&a>35&&a<=50:false})}
function selectedForGroup(g){const selectedId=selectedModels[g.gid];return g.models.find(m=>String(m.id)===String(selectedId))||g.primary||g.models[0]}
function groupAreaLabel(g){
  const vals=g.models.map(x=>areaRank(x.area)).filter(x=>Number.isFinite(x)&&x<999);
  if(!vals.length) return 'Площадь уточняется';
  const min=Math.min(...vals),max=Math.max(...vals);
  return min===max?`До ${min} м²`:`От ${min} до ${max} м²`;
}
function groupPriceLabel(g){
  if(!Number.isFinite(g.minPrice)||g.minPrice===Infinity||!g.maxPrice)return 'Цена по запросу';
  return g.minPrice===g.maxPrice?money(g.minPrice):`от ${money(g.minPrice)}`;
}
function render(){
  const input=document.getElementById('search'),q=(input?.value||'').toLowerCase().trim();
  const list=catalogGroups.filter(g=>areaMatchGroup(g)&&(brandFilter==='all'||g.brand===brandFilter)&&(!maxPrice||g.models.some(p=>Number(p.price)>0&&Number(p.price)<=maxPrice))&&[g.brand,g.series,...g.modelNames].join(' ').toLowerCase().includes(q));
  if(sortMode==='cheap')list.sort((a,b)=>a.minPrice-b.minPrice);if(sortMode==='expensive')list.sort((a,b)=>b.maxPrice-a.maxPrice);
  document.getElementById('result').textContent=list.length+' серий';
  document.getElementById('products').innerHTML=list.map(g=>{
    const current=selectedForGroup(g);
    const specs=current?.specs&&typeof current.specs==='object'?current.specs:{};
    const feature1=escapeText(current?.area||groupAreaLabel(g));
    const feature2=escapeText(specs['Инвертор']&&specs['Инвертор']!=='Уточняется'?specs['Инвертор']:'Охлаждение / обогрев');
    const feature3=escapeText(g.models.length>1?('Моделей: '+g.models.length):'1 модель');
    const title = g.series&&g.series!==current?.name ? `${g.brand} ${g.series}` : `${g.brand}`;
    return `<article class="card product-series-card">
      <a class="product-card-link" href="product.html?id=${encodeURIComponent(current.id)}">
        <div class="product-media product-media-series"><img src="${escapeText(g.cardImage)}" alt="${escapeText(title)}" loading="lazy" decoding="async" width="680" height="850"></div>
        <div class="series-topline">${escapeText(g.brand)} · ${escapeText(groupAreaLabel(g))}</div>
        <h3>${escapeText(title)}</h3>
        <p class="series-subtitle">${escapeText(g.modelNames.slice(0,4).join(' · ')+(g.modelNames.length>4?'…':''))}</p>
      </a>
      <div class="series-features"><span>${feature1}</span><span>${feature2}</span><span>${feature3}</span></div>
      <label class="series-variant-label">Выберите модель
        <select class="series-select" onchange="selectVariantCard('${g.gid}',this.value)">${g.models.map(m=>`<option value="${escapeText(m.id)}" ${String(m.id)===String(current.id)?'selected':''}>${escapeText(m.name)}${Number(m.price)>0?' — '+money(m.price):''}</option>`).join('')}</select>
      </label>
      <div class="series-bottom">
        <div>
          <div class="item-stock ${current.stock!=null&&Number(current.stock)>0?'stock-yes':current.stock===0?'stock-no':''}">${escapeText(stockLabel(current))}</div>
          <div class="price">${Number(current.price)>0?money(current.price):groupPriceLabel(g)}</div>
        </div>
        <div class="product-actions">
          <a class="detail-link" href="product.html?id=${encodeURIComponent(current.id)}">Подробнее →</a>
          ${canBuy(current)?`<button class="buy" onclick="add(${Number(current.id)})">В корзину</button><button class="buy buy-outline" onclick="quickOrder(${Number(current.id)})">Быстрый заказ</button>`:Number(current.price)>0&&current.stock===0?'<span class="muted">Нет в продаже</span>':''}
        </div>
      </div>
    </article>`;
  }).join('')||'<p>По выбранным параметрам товары не найдены.</p>'
}
document.querySelectorAll('.filters button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.filters button').forEach(x=>x.classList.remove('active'));b.classList.add('active');area=b.dataset.a;render()});
function selectVariantCard(gid,id){selectedModels[gid]=id;render()}
function setBrand(value){brandFilter=value;render()}
function setMaxPrice(value){maxPrice=Number(value)||0;render()}
function setSort(value){sortMode=value;render()}
function quickOrder(id){const p=products.find(x=>String(x.id)===String(id));if(!p||!canBuy(p))return;MShopCart.add(id,products);MShopCart.checkout()}
function add(id){MShopCart.add(id,products)}
function update(){MShopCart.notify()}
function quiz(){openM(`<h2>Подбор кондиционера</h2><p>Откройте Муравей AI в правом нижнем углу — он поможет подобрать вариант по площади и бюджету.</p><button class="submit" onclick="closeM()">Понятно</button>`)}
function openM(html){document.getElementById('mc').innerHTML=html;document.getElementById('modal').classList.add('show')}
function closeM(){document.getElementById('modal').classList.remove('show')}
load();
