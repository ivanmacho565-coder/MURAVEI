/* Shared catalog: Netlify API with read-only static fallback for local preview. */
(()=>{
let cached=null;
async function load(){
  try{
    const r=await fetch('/.netlify/functions/catalog',{cache:'no-store'});
    if(r.ok){const j=await r.json();if(Array.isArray(j.products)){cached=j.products;return cached;}}
  }catch(e){console.warn('Catalog API not available, using static catalog',e)}
  const r=await fetch('products.json?version=pro1',{cache:'no-store'});
  if(!r.ok)throw Error('Каталог не загружен');
  const data=await r.json();if(!Array.isArray(data))throw Error('Ошибка формата каталога');cached=data;return data;
}
window.MCatalog={load,get cached(){return cached}};
})();
