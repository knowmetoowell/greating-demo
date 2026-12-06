import { products, taxonomy, campaigns, articles } from './shop-data.js';
import { account, bill, blank, care, cart, checkout, checkoutTotal, content, esc, linesFor, link, listing, nutritionPage, product, productCards, shipping, support } from './shop-view.js';
import './shop.css';

const key = 'greating.local.shop.v1';
const defaults = { basket:{},saved:[],scraps:[],searches:[],coupons:[],orders:[],reviews:[],inquiries:[],addresses:[],profile:null,shipping:'',recommendation:null };
let existing;
try { existing = JSON.parse(localStorage.getItem(key)); } catch { existing = null; }
const state = { ...defaults, ...existing };
const $ = selector => document.querySelector(selector);
let toastTimer;

const marketNav = [['/shop?group=best','베스트'],['/shop?group=new','신상품'],['/shop?group=sale','특가'],['/events','기획전/이벤트'],['/lounge','라운지'],['/shop?group=lunch','맞춤도시락'],['/brands','브랜드직송관'],['/nutrition','무료영양진단']];
const careNav = [['/care','식단추천'],['/care/disease','질환맞춤'],['/care/healthy','건강식단'],['/care/easy','간편식단(냉동)'],['/lounge/lab','식단연구소'],['/lounge/letter','웰니스레터'],['/nutrition','무료영양진단']];
const knownGroups = { 50:'all',8478:'side',8499:'soup',7738:'lunch',8504:'rice',9166:'salad',8514:'ingredients',9171:'kids',11138:'senior',10861:'wellness',11087:'nutrition',11118:'kitchen',8547:'subscription' };
const aliases = {
  '/index.html':'/', '/careMain':'/care', '/best/bestList':'/shop?group=best', '/market/saleList':'/shop?group=sale',
  '/display/promotionList':'/events', '/story/storyMain':'/lounge', '/story/brandStoryMain':'/lounge/brand',
  '/story/greatingLife/greatingLifeList':'/lounge/magazine', '/story/month/monthStoryList':'/lounge/tv',
  '/market/brandMarketList':'/brands', '/market/bestReviewList':'/reviews', '/healthCare/careChatbot':'/nutrition',
  '/order/orderCart':'/cart', '/member/join/memberjoin':'/join', '/myPage/randomCouponRegist':'/coupon',
  '/myPage/myScrap':'/scrap', '/serviceCenter/serviceCenterMain':'/help', '/serviceCenter/notice':'/help/notice',
  '/serviceCenter/faq':'/help/faq', '/serviceCenter/myPersonalInquery':'/help/inquiry', '/serviceCenter/qna':'/help/feedback',
  '/spComn/checkAddress':'/shipping', '/groupOrder/groupOrderMain':'/help/partners',
};

function route() {
  const path = location.pathname.replace(/\/$/,'') || '/';
  let mapped = aliases[path] || path+location.search;
  const original = new URLSearchParams(location.search);
  if(path==='/market/marketList') mapped='/shop?group='+(original.get('SORT_TYPE')==='dvNew'?'new':knownGroups[original.get('ctgryId')]||'all');
  if(path==='/market/marketDetail') mapped='/product/'+({'102381':5,'122070':6,'162022':7,'172294':8,'180472':9,'182080':12,'182096':13}[original.get('itemId')]||'unknown');
  const [pathname,query] = mapped.split('?');
  return { path:pathname,params:new URLSearchParams(query) };
}

export function navigate(href) {
  const url = new URL(href,location.href);
  if(url.origin!==location.origin) return;
  if(location.pathname+location.search!==url.pathname+url.search) history.pushState({},'',url.pathname+url.search);
  render();
  window.scrollTo(0,0);
  ($('#shop-page').hidden ? $('#main') : $('#shop-title'))?.focus({preventScroll:true});
}

function persist() {
  try { localStorage.setItem(key,JSON.stringify(state)); } catch { /* Session actions still work. */ }
  updateBadge();
}

function updateBadge() {
  const quantity = Object.values(state.basket).reduce((sum,line)=>sum+line.qty,0);
  $('.cart-count').textContent=quantity;
  $('.cart').setAttribute('aria-label',`장바구니, 상품 ${quantity}개`);
}

function notify(message) {
  const toast=$('.toast');
  toast.textContent=message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove('visible'),2600);
}

export function addToCart(id, quantity=1, kind, schedule='', feedback=true) {
  const item=products.find(p=>p.id===Number(id));
  if (!item || item.sold) return null;
  const group=kind==='gift'?'gift':item.tags.includes('brand')?'brand':'normal';
  const delivery= item.tags.includes('subscription') && ['매주 화요일','매주 목요일','격주 목요일'].includes(schedule) ? schedule : '';
  const idKey=[group,item.id,delivery].join(':');
  const count=Number.isFinite(+quantity) ? Math.max(1,Math.min(99,Math.trunc(+quantity))) : 1;
  state.basket[idKey]={id:item.id,qty:Math.min(99,(state.basket[idKey]?.qty ?? 0)+count),kind:group,schedule:delivery,selected:true};
  persist();
  if(feedback) notify('장바구니에 담았습니다.');
  return {group,idKey};
}

export function shopSearch(query) {
  const value=String(query).trim().slice(0,100);
  if(value) {
    state.searches=[value,...state.searches.filter(s=>s!==value)].slice(0,8);
    persist();
  }
  navigate(value?'/shop?q='+encodeURIComponent(value):'/shop');
}

function navMarkup(items) {
  return items.map(([href,label])=>link(href,label)).join('');
}

function updateShell({path,params}) {
  const isCare=path==='/care'||path.startsWith('/care/')||path==='/nutrition'||['/lounge/lab','/lounge/letter'].includes(path);
  $('.nav-links').innerHTML=navMarkup(isCare?careNav:marketNav);
  $('.utilities').innerHTML=navMarkup([[state.profile?'/account':'/login',state.profile?'마이페이지':'로그인'],['/join','회원가입'],['/coupon','쿠폰등록'],['/scrap','스크랩'],['/help','고객센터']]);
  $('.mobile-utilities').innerHTML=navMarkup([['/account','마이페이지'],['/coupon','쿠폰등록'],['/scrap','스크랩'],['/help','고객센터']]);
  $('.market-switch').querySelectorAll('a').forEach(anchor=>{
    const active=(anchor.pathname==='/care')===isCare;
    anchor.classList.toggle('active',active);
    if(active) anchor.setAttribute('aria-current','true'); else anchor.removeAttribute('aria-current');
  });
  const categoryMenu=$('#category-menu');
  categoryMenu.innerHTML='<p>상품 카테고리</p><div class="category-directory">'+taxonomy.map(([id,name])=>link('/shop?group='+id,name,'quick-chip')).join('')+'</div>'+link('/shop','전체 상품 보기','shop-button');
  const input=$('#search-input');
  input.value=path==='/shop'?(params.get('q')||''):'';
  updateBadge();
}

function render(keepFocus=false) {
  const info=route();
  const {path,params}=info;
  const home=path==='/';
  if(!keepFocus) updateShell(info);
  $('#home-page').hidden=!home;
  const page=$('#shop-page');
  page.hidden=home;
  if(home) {
    document.title='건강마켓 | 그리팅 로컬 데모';
    homeSections();
    return;
  }
  const section=path.split('/')[1];
  const current=keepFocus ? document.activeElement : null;
  const focusEntry=current?.dataset ? Object.entries(current.dataset).find(([attr])=>['shopSave','shopScrap','lineQty','lineSelect','selectKind','shopStock','shopSort'].includes(attr)) : null;
  const views={
    shop:()=>listing(params,state),product:()=>product(path.split('/')[2],params,state),
    cart:()=>cart(params,state),checkout:()=>checkout(params,state),care:()=>care(path,params,state),
    nutrition:()=>nutritionPage(state,params),help:()=>support(path,params,state),shipping:()=>shipping(state),
    account:()=>account(path,params,state),login:()=>account(path,params,state),join:()=>account(path,params,state),
    coupon:()=>account(path,params,state),scrap:()=>account(path,params,state),events:()=>content(path,params,state),
    lounge:()=>content(path,params,state),reviews:()=>content(path,params,state),brands:()=>content(path,params,state),
  };
  page.innerHTML=(views[section]||(()=>'<h1 id="shop-title">페이지를 찾을 수 없습니다</h1>'+blank('메뉴에서 다른 화면을 선택하세요.','/','홈으로')))();
  const heading=$('#shop-title');
  heading.tabIndex=-1;
  document.title=heading.textContent+' | 그리팅 로컬 데모';
  if(focusEntry) {
    const [attribute,value]=focusEntry;
    const attr=attribute.replace(/[A-Z]/g,ch=>'-'+ch.toLowerCase());
    page.querySelector(`[data-${attr}="${CSS.escape(value)}"]`)?.focus({preventScroll:true});
  }
}

function refresh() { render(true); }
const short = (value, length=160) => String(value||'').trim().slice(0,length);

function submitForm(form, submitter) {
  const data = new FormData(form);
  const action = form.dataset.shopForm;
  const item=Number(data.get('id'));
  if(action==='buy') {
    const buyNow=submitter?.value==='checkout';
    const placed=addToCart(item,Number(data.get('quantity')),data.get('kind'),data.get('schedule'),!buyNow);
    if(placed&&buyNow) {
      for(const line of linesFor(state,placed.group)) state.basket[line.key].selected=line.key===placed.idKey;
      persist();
      navigate('/checkout?tab='+placed.group);
    }
    return;
  }
  if(action==='checkout') {
    const kind=data.get('kind');
    if(!['normal','gift','brand'].includes(kind)||!data.get('consent')||!short(data.get('name'),60)||!short(data.get('address'))) return;
    const selected=linesFor(state,kind).filter(line=>line.selected);
    if(!selected.length) return;
    const coupon=data.get('coupon')==='1'&&state.coupons.length>0;
    const total=bill(selected,coupon).total;
    const id='GT-'+crypto.randomUUID().slice(0,8).toUpperCase();
    state.orders.unshift({id,date:new Date().toLocaleDateString('ko-KR'),total,shipping:data.get('shipping')==='택배배송'?'택배배송':'새벽배송',giftMessage:kind==='gift'?short(data.get('gift-message'),100):'',products:selected.map(line=>({title:line.item.title,qty:line.qty})),cancelled:false});
    selected.forEach(line=>delete state.basket[line.key]);
    if(coupon) state.coupons=[];
    persist();
    navigate('/account/orders?id='+id);
    notify('데모 주문이 접수됐습니다.');
    return;
  }
  if(action==='coupon') {
    if(short(data.get('code'),32).toUpperCase()!=='GREETING3000') return notify('등록할 수 없는 코드입니다.');
    if(state.coupons.length) return notify('이미 등록한 쿠폰입니다.');
    state.coupons=['GREETING3000'];
    notify('쿠폰을 등록했습니다.');
  } else if(action==='login') {
    const name=short(data.get('name'),40);
    if(!name) return;
    state.profile={name};
    persist();
    navigate('/account');
    return;
  } else if(action==='review') {
    const text=short(data.get('text'),800);
    const rating=Number(data.get('rating'));
    if(!text||!products.some(p=>p.id===item)||!Number.isInteger(rating)||rating<1||rating>5) return;
    state.reviews.unshift({id:item,rating,text});
    notify('로컬 후기를 등록했습니다.');
  } else if(action==='inquiry') {
    const subject=short(data.get('subject'),90),text=short(data.get('text'),800);
    const product=Number(data.get('product'));
    const kind=short(data.get('kind'),24)||'product';
    if(!subject||!text) return;
    state.inquiries.unshift({subject,text,kind,product});
    notify('문의를 이 브라우저에 저장했습니다.');
  } else if(action==='faq') {
    const q=short(data.get('faq'),80);
    navigate(q?'/help/faq?q='+encodeURIComponent(q):'/help/faq');
    return;
  } else if(action==='shipping') {
    const zip=short(data.get('zip'),5);
    if(!/^\d{5}$/.test(zip)) return;
    state.shipping=zip;
  } else if(action==='address') {
    const name=short(data.get('name'),40),address=short(data.get('address'));
    if(!name||!address) return;
    state.addresses.unshift({id:crypto.randomUUID(),name,address});
    notify('샘플 배송지를 추가했습니다.');
  } else if(action==='nutrition') {
    const goal=short(data.get('goal'),30),taste=short(data.get('taste'),30),temp=short(data.get('storage'),10);
    const tag=goal==='국이나 반찬'?'soup':goal==='채소를 곁들인 한 끼'?'salad':'lunch';
    const matched=products.filter(p=>!p.sold&&p.tags.includes(tag)&&(!temp||p.temp===temp));
    if(taste==='매콤한 맛') matched.sort((a,b)=>Number(/매콤|김치|떡볶이/.test(b.title))-Number(/매콤|김치|떡볶이/.test(a.title)));
    state.recommendation={title:goal,summary:[taste,temp].filter(Boolean).join(' · '),items:(matched.length?matched:products.filter(p=>p.tags.includes(tag))).slice(0,4).map(p=>p.id)};
    persist();
    navigate('/nutrition?result=1');
    return;
  } else return;
  persist();
  refresh();
}

function handleClick(event) {
  const anchor=event.target.closest('a[data-route]');
  if(anchor&&event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey) {
    event.preventDefault();
    navigate(anchor.getAttribute('href'));
    return;
  }
  const button=event.target.closest('button');
  if(!button) return;
  const {shopAdd,shopSave,shopScrap,shopLogout,lineDelete,deleteKind,orderCancel,addressDelete,shopClearSearch}=button.dataset;
  if(shopAdd) { addToCart(shopAdd); return; }
  if(shopSave) {
    const id=Number(shopSave), already=state.saved.includes(id);
    state.saved=already?state.saved.filter(n=>n!==id):[...state.saved,id];
    notify(already?'찜을 취소했습니다.':'찜한 상품에 저장했습니다.');
  } else if(shopScrap) {
    const already=state.scraps.includes(shopScrap);
    state.scraps=already?state.scraps.filter(a=>a!==shopScrap):[...state.scraps,shopScrap];
    notify(already?'스크랩을 취소했습니다.':'스크랩에 저장했습니다.');
  } else if(shopLogout!==undefined) {
    state.profile=null;
    persist();
    navigate('/login');
    return;
  } else if(lineDelete) delete state.basket[lineDelete];
  else if(deleteKind) linesFor(state,deleteKind).filter(l=>l.selected).forEach(l=>delete state.basket[l.key]);
  else if(orderCancel) {
    const order=state.orders.find(o=>o.id===orderCancel);
    if(order&&!order.cancelled) { order.cancelled=true; notify('데모 주문을 취소했습니다.'); }
  } else if(addressDelete) state.addresses=state.addresses.filter(a=>a.id!==addressDelete);
  else if(shopClearSearch!==undefined) { state.searches=[]; notify('최근 검색어를 지웠습니다.'); }
  else return;
  persist();
  refresh();
}

function handleChange(event) {
  const control=event.target;
  const {lineQty,lineSelect,selectKind,shopStock,shopSort}=control.dataset;
  if(lineQty&&state.basket[lineQty]) {
    state.basket[lineQty].qty=Math.max(1,Math.min(99,Math.trunc(Number(control.value))||1));
  } else if(lineSelect&&state.basket[lineSelect]) state.basket[lineSelect].selected=control.checked;
  else if(selectKind) linesFor(state,selectKind).forEach(l=>{state.basket[l.key].selected=control.checked;});
  else if(shopStock!==undefined||shopSort!==undefined) {
    const {params}=route();
    params.delete('page');
    if(shopStock!==undefined) { if(control.checked) params.set('stock','1'); else params.delete('stock'); }
    else params.set('sort',control.value);
    navigate('/shop?'+params);
    return;
  } else if(control.dataset.checkoutAddress!==undefined) {
    const savedAddress=state.addresses.find(a=>a.id===control.value);
    control.form.elements.namedItem('address').value=savedAddress?.address ?? '';
    return;
  } else if(control.name==='coupon'&&control.closest('[data-shop-form="checkout"]')) {
    $('#checkout-totals').innerHTML=checkoutTotal(route().params,state,control.checked);
    return;
  } else return;
  persist();
  refresh();
}

function homeSections() {
  const host=$('#home-sections');
  const show=(title,desc,href,inner)=>`<section class="frame home-feature"><div class="catalog-heading"><div><p class="eyebrow">${desc}</p><h2>${title}</h2></div>${link(href,'더 보기 ›')}</div>${inner}</section>`;
  const tiles=items=>`<div class="home-tiles">${items.map(([href,title,desc])=>`<a href="${href}" data-route><strong>${esc(title)}</strong><span>${esc(desc)}</span></a>`).join('')}</div>`;
  host.innerHTML=
    show('그리팅 큐레이션','오늘의 한 끼를 고르는 법','/events',tiles(campaigns.map(([id,title,desc])=>['/events/'+id,title,desc])))+
    show('그리팅이 자신있게 추천드려요','SALE','/shop?group=sale',productCards(products.filter(p=>p.tags.includes('sale')).slice(0,4),state.saved))+
    show('맛있게 즐기는 저당 한 끼','식단 기획전','/events/low-sugar',productCards(products.filter(p=>p.sub.includes('저당플랜')).slice(0,4),state.saved))+
    show('많이 찾는 상품','BEST','/shop?group=best',productCards(products.filter(p=>p.tags.includes('best')).slice(0,4),state.saved))+
    show('처음 만나는 신상품','NEW','/shop?group=new',productCards(products.filter(p=>p.tags.includes('new')).slice(-4).reverse(),state.saved))+
    show('건강마켓 정기구독','매주 집에서 만나는 반찬','/shop?group=subscription',productCards(products.filter(p=>p.tags.includes('subscription')),state.saved))+
    show('그리팅 라운지','식탁에 곁들이는 이야기','/lounge',tiles(articles.slice(0,3).map(([id,label,head])=>['/lounge/'+id,label,head])))+
    show('BEST 리뷰 라운지','상품을 이용한 분들의 이야기','/reviews',tiles([['/reviews','리뷰 모아 보기','등록한 후기를 읽을 수 있습니다.'],['/product/1?tab=reviews','후기 남기기','샘플 상품의 후기 화면을 엽니다.']]))+
    show('브랜드직송관','브랜드의 상품을 한 곳에서','/brands',productCards(products.filter(p=>p.tags.includes('brand')).slice(0,4),state.saved))+
    show('공지사항','도움이 필요하신가요?','/help/notice',tiles([['/help/faq','자주 하는 질문','배송, 상품, 주문 안내'],['/help/inquiry','1:1 문의','샘플 문의 접수'],['/shipping','배송 안내','새벽배송 및 택배배송']]));
}

export function startShop() {
  document.addEventListener('click',handleClick);
  document.addEventListener('change',handleChange);
  document.addEventListener('submit',event=>{
    if(!event.target.matches('[data-shop-form]')) return;
    event.preventDefault();
    submitForm(event.target,event.submitter);
  });
  window.addEventListener('popstate',()=>render());
  render();
}
