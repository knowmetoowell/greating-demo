import './style.css';
import { products } from './shop-data.js';
import { addToCart, navigate, shopSearch, startShop } from './shop.js';

const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const categories = [
  ['lunch', '맞춤도시락', '🍱'], ['side', '메인요리/반찬', '🥘'], ['soup', '국/탕/찌개', '🍲'],
  ['wellness', '나를 돌보는 수양 한 상', '🥄'], ['rice', '밥/면/죽', '🍚'],
  ['salad', '샐러드/디저트/분식', '🥗'], ['ingredients', '식재료', '🥑'], ['kids', '키즈', '🧀'],
];
const featured = [
  ['/events/welcome', '첫구매 100원', '100'], ['subscription', '반찬 정기구독', '▣'],
  ['/nutrition', '맞춤 식단 추천', '🥗'], ['new', '신상품', '🌱'], ['senior', '효도는 이렇게', '🌾'],
];
const banners = [
  { style: 'subscribe', kicker: '클릭 한 번으로 매주 집 앞까지', title: '반찬, 이제<br>정기구독 하세요', note: '필요한 반찬을 간편하게', filter: '/events/home-meal' },
  { style: 'offer', kicker: 'GREATING × 건강마켓', title: '건강한 첫 장보기<br>첫구매 100원', note: '샘플 특가 상품 둘러보기', filter: '/events/welcome' },
  { style: 'wellness', kicker: '나를 돌보는 수양 한 상', title: '내 몸이 좋아하는<br>건강한 한 끼', note: '오늘의 추천 식단 보기', filter: '/care' },
  { style: 'arrivals', kicker: '이번 주 건강마켓', title: '새롭게 만나는<br>그리팅 신상품', note: '신상품 둘러보기', filter: 'new' },
];
const filters = [
  ['all', '전체'], ['best', '베스트'], ['new', '신상품'], ['sale', '특가'], ...categories,
];
const won = (value) => `${value.toLocaleString('ko-KR')}원`;
const $ = (selector) => document.querySelector(selector);
const menu = $('#category-menu');
const categoryTrigger = $('.category-trigger');
const mobile = matchMedia('(max-width: 700px)');
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
let activeFilter = 'all';
let heroIndex = 0;
let playing = !prefersReduced.matches;
let hover = false;

const shortcut = ([filter, label, glyph]) => `<a href="${filter.startsWith('/') ? filter : '/shop?group='+filter}" class="quick-chip" data-route>
  <span class="chip-icon" aria-hidden="true">${glyph}</span>${label}${label === '첫구매 100원' ? '<small>NEW</small>' : ''}
</a>`;
$('#featured-shortcuts').innerHTML = featured.map(shortcut).join('');
$('#category-shortcuts').innerHTML = categories.map(shortcut).join('');
$('.catalog-filters').innerHTML = filters.slice(0, 7).map(([key, label]) =>
  `<button type="button" data-filter="${key}" aria-pressed="false">${label}</button>`).join('');

const promoArt = `<svg class="promo-art" viewBox="0 0 280 180" aria-hidden="true">
  <path d="m37 74 9-18m-18 6 19 7m173 79 8-15m-15 4 18 6m17-91 6-17m-15 7 17 5" stroke="#fff4db" stroke-width="4" stroke-linecap="round"/>
  <path d="M16 116c27-3 25 16 41 18m157-112c-1 15 12 20 31 16m4 76c7 15 17 17 25 9" fill="none" stroke="#ef986e" stroke-width="4" stroke-linecap="round"/>
  <g transform="translate(95 31) rotate(12 62 62)">
    <path d="M64 36C24 34 25 3 45 12c10 4 18 16 19 24Zm0 0C71 1 100 0 98 16c-1 10-17 20-34 20Z" fill="none" stroke="#e85a56" stroke-width="7"/>
    <rect x="18" y="48" width="93" height="86" rx="10" fill="#ec6b67"/>
    <rect x="18" y="48" width="46" height="86" rx="9" fill="#f5857b"/>
    <rect x="9" y="33" width="110" height="28" rx="8" fill="#f49083"/>
    <path d="M55 33h20v101H55z" fill="#ffe4af"/>
  </g>
  <g transform="translate(28 105) rotate(-15)">
    <rect width="66" height="39" rx="8" fill="#f7a492" stroke="#fff3e2" stroke-width="3"/>
    <path d="M34 10v18m-9-9h18" stroke="#fff3e2" stroke-width="4" stroke-linecap="round"/>
  </g>
</svg>`;

function renderHero() {
  const wrap = (index) => (index + banners.length) % banners.length;
  const card = (index, extra = '') => {
    const banner = banners[wrap(index)];
    return `<button type="button" class="hero-card ${banner.style} ${extra}" data-home-destination="${banner.filter.startsWith('/')?banner.filter:'/shop?group='+banner.filter}" ${extra.startsWith('peek') ? 'tabindex="-1" aria-hidden="true" disabled' : ''}>
      ${banner.style === 'offer' ? promoArt : ''}
      <span class="hero-copy"><span class="hero-kicker">${banner.kicker}</span>
      <strong>${banner.title}</strong><span class="hero-note">${banner.note} <span aria-hidden="true">›</span></span></span>
    </button>`;
  };
  $('#hero-slides').innerHTML = card(heroIndex - 1, 'peek peek-left') + card(heroIndex)
    + (!mobile.matches ? card(heroIndex + 1) : '') + card(heroIndex + (mobile.matches ? 1 : 2), 'peek peek-right');
  $('.hero-indicator').querySelectorAll('button').forEach((button, index) => {
    if (index === heroIndex) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  $('.hero-counter').textContent = `0${heroIndex + 1} / 0${banners.length}`;
}

function renderPlayback() {
  const button = $('.autoplay');
  button.innerHTML = icon(playing ? 'pause' : 'play');
  button.setAttribute('aria-label', playing ? '배너 자동 재생 일시 정지' : '배너 자동 재생 시작');
}

function stepHero(amount) {
  heroIndex = (heroIndex + amount + banners.length) % banners.length;
  renderHero();
}

function manageMenu(open, restoreFocus = false) {
  menu.hidden = !open;
  categoryTrigger.setAttribute('aria-expanded', String(open));
  if (restoreFocus) categoryTrigger.focus();
}

function renderCatalog() {
  const label = filters.find(([key]) => key === activeFilter)?.[1] ?? '전체';
  $('#catalog-title').textContent = activeFilter === 'all' ? '지금 많이 찾는 메뉴' : label;
  $('.catalog-filters').querySelectorAll('button').forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter)));
  const found = products.filter(product=>!product.sold&&(activeFilter==='all'||product.tags.includes(activeFilter))).slice(0,4);
  $('#result-status').textContent = `상품 ${found.length}개`;
  $('.product-grid').innerHTML = found.length ? found.map((product) => `<article class="product">
      <div class="product-photo photo-${product.photo}" aria-hidden="true">
        <span>${product.tags.includes('new') ? 'NEW' : '건강마켓'}</span>
      </div>
      <div class="product-body">
        <h3><a href="/product/${product.id}" data-route>${product.title}</a></h3><p>${product.description}</p>
        <div class="product-bottom"><div>${product.oldPrice ? `<del>${won(product.oldPrice)}</del>` : ''}<strong>${won(product.price)}</strong></div>
        <button type="button" class="add-cart" data-add="${product.id}" aria-label="${product.title} 장바구니에 담기">${icon('plus')}</button></div>
      </div>
    </article>`).join('') : '<p class="no-results">조건에 맞는 샘플 상품이 없습니다.</p>';
}

$('.hero-indicator').innerHTML = banners.map((_, index) =>
  `<button type="button" data-slide="${index}" aria-label="${index + 1}번 배너"></button>`).join('');
renderHero();
renderPlayback();
renderCatalog();
mobile.addEventListener('change', renderHero);
prefersReduced.addEventListener('change', () => {
  if (prefersReduced.matches) playing = false;
  renderPlayback();
});
$('.hero-window').addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') hover = true; });
$('.hero-window').addEventListener('pointerleave', () => { hover = false; });
setInterval(() => {
  if (playing && !hover && !document.hidden && !$('#home-page').hidden && !$('.hero').contains(document.activeElement)) stepHero(1);
}, 6000);
$('.autoplay').addEventListener('click', () => { playing = !playing; renderPlayback(); });
$('.search').addEventListener('submit', (event) => {
  event.preventDefault();
  shopSearch($('#search-input').value);
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if ((!event.target.closest('.category-wrap') || event.target.closest('a[data-route]')) && !menu.hidden) manageMenu(false);
  if (!button) return;
  const data = button.dataset;
  if (button === categoryTrigger) manageMenu(menu.hidden);
  if (data.step) stepHero(Number(data.step));
  if (data.slide !== undefined) { heroIndex = Number(data.slide); renderHero(); }
  if (data.filter) { activeFilter=data.filter; renderCatalog(); }
  if (data.homeDestination) navigate(data.homeDestination);
  if (data.add) addToCart(data.add);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !menu.hidden) manageMenu(false, true);
});
startShop();
