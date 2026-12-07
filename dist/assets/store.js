const storefrontBase=document.body.dataset.base||'';
const menu=document.querySelector('.menu');
menu.addEventListener('click',()=>menu.setAttribute('aria-expanded',document.getElementById('mobile').classList.toggle('open')));
const key='soulstone-bag-v1';
function readBag(){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
let bag=readBag();
function updateCount(){
 document.querySelector('#count').textContent='('+Object.values(bag).reduce((a,b)=>a+Number(b),0)+')';
}
function save(){localStorage.setItem(key,JSON.stringify(bag));updateCount()}
updateCount();
const notice=document.querySelector('.bagnotice');
let noticeTimer;
document.addEventListener('click',event=>{
 const btn=event.target.closest('[data-quick]');
 if(!btn)return;
 const handle=btn.dataset.quick;
 bag=readBag();
 const limited=(bag[handle]||0)>=99;
 if(!limited){bag[handle]=(bag[handle]||0)+1;save()}
 const name=btn.closest('.card').querySelector('h3').textContent;
 const link=document.createElement('a');link.href=storefrontBase+'/bag/';link.textContent='View bag';link.className='under';
 notice.replaceChildren(document.createTextNode(limited?'Bag limit reached for '+name+'. ':name+' added. '),link);
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>notice.replaceChildren(),4500);
});
window.addEventListener('pageshow',()=>{bag=readBag();updateCount()});
window.addEventListener('storage',()=>{bag=readBag();updateCount()});
const form=document.querySelector('[data-add]');
if(form)form.addEventListener('submit',event=>{
 event.preventDefault();
 const handle=form.dataset.add;
 bag[handle]=Math.min(99,(bag[handle]||0)+form.querySelector('input').valueAsNumber);
 save();
 document.querySelector('#added').innerHTML=`Added to your bag. <a class="under" href="${storefrontBase}/bag/">View bag</a>`;
});
const picker=document.querySelector('.departments');
if(picker){
 const buttons=[...picker.querySelectorAll('button')],q=document.querySelector('#q'),subtype=document.querySelector('#filter');
 let active=buttons[0].dataset.dept;
 const grid=picker.parentElement.querySelector('.grid');
 const cards=[...grid.querySelectorAll('.card')];
 const pageSize=8;
 let page=1;
 const pager=document.createElement('nav');
 pager.className='product-pages';
 pager.setAttribute('aria-label','Product pages');
 pager.innerHTML='<button type="button">Previous</button><span aria-live="polite"></span><button type="button">Next</button>';
 grid.after(pager);
 const [previous,next]=pager.querySelectorAll('button');
 function render(){
  if(subtype){subtype.hidden=active==='Thene Varam';if(subtype.hidden)subtype.selectedIndex=0}
  let count=0;
  for(const card of cards){
   const matches=(active==='All products'||active===card.dataset.department)
    &&(!q||card.dataset.search.includes(q.value.trim().toLowerCase()))
    &&(!subtype||subtype.selectedIndex===0||subtype.value===card.dataset.cat);
   card.hidden=!matches||Math.floor(count/pageSize)!==page-1;
   if(matches)count++;
  }
  const pages=Math.ceil(count/pageSize);
  previous.disabled=page===1;
  next.disabled=page>=pages;
  pager.hidden=pages<=1;
  pager.querySelector('span').textContent='Page '+page+' of '+pages;
  const empty=document.querySelector('#empty');if(empty)empty.hidden=count>0;
 }
 function filter(){page=1;render()}
 function changePage(step){
  page+=step;render();
  const first=grid.querySelector('.card:not([hidden]) a');
  if(first){first.focus({preventScroll:true});grid.scrollIntoView({block:'start'})}
 }
 previous.addEventListener('click',()=>changePage(-1));
 next.addEventListener('click',()=>changePage(1));
 for(const btn of buttons)btn.addEventListener('click',()=>{active=btn.dataset.dept;for(const b of buttons)b.setAttribute('aria-pressed',String(b===btn));filter()});
 q?.addEventListener('input',filter);subtype?.addEventListener('change',filter);filter();
 if(q&&location.search.includes('search=1'))q.focus();
}
const area=document.querySelector('#bag');
if(area)fetch('/assets/catalog.json').then(r=>r.json()).then(products=>{
 function render(){
  let sum=0,pending=false;
  const lines=products.filter(p=>bag[p.handle]>0).map(p=>{
   const qty=bag[p.handle];if(p.price==null)pending=true;else sum+=qty*p.price;
   return `<div class="cartrow"><img src="/assets/${p.handle}.webp" alt=""><div><a href="${storefrontBase}/products/${p.handle}/"><h2>${p.name}</h2></a><span class="meta">${p.grams} g · ${p.price==null?"Price pending":"₹"+p.price+" each"}</span></div><input class="cartqty" data-qty="${p.handle}" type="number" aria-label="Quantity of ${p.name}" min="1" max="99" value="${qty}"><span>${p.price==null?"Price pending":"₹"+qty*p.price}</span><button data-remove="${p.handle}">Remove</button></div>`
  });
  area.innerHTML=lines.length?lines.join('')+`<p class="total">${pending?"Priced items ₹"+sum+" · Thene Varam price pending":"Subtotal ₹"+sum}</p><p class="meta">Storefront preview. Checkout is available when this theme is installed on Shopify.</p>`:`<p class="empty">Your bag is empty.</p><a class="btn" href="${storefrontBase}/shop/">Explore products</a>`;
 }
 area.addEventListener('change',e=>{if(e.target.dataset.qty){bag[e.target.dataset.qty]=Math.min(99,Math.max(1,Math.trunc(e.target.valueAsNumber)||1));save();render()}});
 area.addEventListener('click',e=>{if(e.target.dataset.remove){delete bag[e.target.dataset.remove];save();render()}});
 render();
});
