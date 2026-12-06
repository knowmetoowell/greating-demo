import { taxonomy, products, careGroups, articles, campaigns, faqs } from './shop-data.js';

export const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
export const won = value => value.toLocaleString('ko-KR') + '원';
export const link = (href, label, cls = '') => `<a class="${cls}" href="${esc(href)}" data-route>${esc(label)}</a>`;
const primary = (href, label) => link(href, label, 'shop-button primary');
const secondary = (href, label) => link(href, label, 'shop-button');
const btn = (text, attributes = '', cls = '') => `<button class="shop-button ${cls}" ${attributes}>${text}</button>`;
const shopUrl = (group, sub = '') => '/shop?' + new URLSearchParams(sub ? { group, sub } : { group });
const photo = (item, extra = '') => `<div class="shop-photo ${item.photo ? 'photo-'+item.photo : 'photo-placeholder'} ${extra}" aria-hidden="true"></div>`;
const productById = id => products.find(p => p.id === Number(id));
export const groupLabels = { all:'전체 상품',best:'베스트',new:'신상품',sale:'특가',brand:'브랜드직송관',care:'식단 상품',...Object.fromEntries(taxonomy.map(([k,v])=>[k,v])) };
const tabs = entries => `<nav class="shop-tabs">${entries.map(([href,text,active]) => `<a href="${esc(href)}" data-route${active?' class="selected" aria-current="page"':''}>${esc(text)}</a>`).join('')}</nav>`;
const title = (name, note = '', group = '건강마켓') => `<div class="shop-breadcrumb">${link('/','홈')} <span>›</span> ${esc(group)} <span>›</span> ${esc(name)}</div>
<h1 id="shop-title">${esc(name)}</h1>${note ? `<p class="shop-lead">${esc(note)}</p>` : ''}`;
export const blank = (text, href = '/shop', label = '상품 둘러보기') => `<div class="shop-empty"><p>${esc(text)}</p>${secondary(href,label)}</div>`;
const wrap = (heading, body, note, group) => title(heading,note,group) + body;
const field = (label, name, placeholder = '', type = 'text', extra = '') => `<label class="shop-field"><span>${esc(label)}</span><input name="${name}" type="${type}" placeholder="${esc(placeholder)}" required ${extra}></label>`;
const messageField = (label, name) => `<label class="shop-field"><span>${esc(label)}</span><textarea name="${name}" required maxlength="800"></textarea></label>`;
const infoCard = (label, description, href, cls = '') => `<article class="shop-info-card ${cls}"><h2>${esc(label)}</h2><p>${esc(description)}</p>${secondary(href,'자세히 보기')}</article>`;
const form = (name, content, submit) => `<form class="shop-form" data-shop-form="${name}">${content}${btn(submit,'type="submit"','primary')}</form>`;
const sectionGrid = (items) => `<div class="shop-info-grid">${items.join('')}</div>`;
const linkedTiles = (items) => `<div class="shop-tile-grid">${items.map(([label,desc,href,img]) => `<article class="shop-tile">${img ? photo({photo:img}) : ''}
<div><h2>${link(href,label)}</h2><p>${esc(desc)}</p>${secondary(href,'자세히 보기')}</div></article>`).join('')}</div>`;

export function productCards(items, saved) {
  return `<div class="shop-grid">${items.map(p => `<article class="shop-product">
    <a href="/product/${p.id}" data-route class="shop-card-photo" aria-label="${esc(p.title)} 상세 보기">${photo(p)}<span>${p.sold ? '품절' : p.temp}</span></a>
    <div class="shop-card-body"><small>${esc(p.brand)}</small><h2>${link('/product/'+p.id,p.title)}</h2><p>${esc(p.description)}</p>
    <div class="shop-card-price">${p.oldPrice ? `<strong class="discount">${Math.round((1-p.price/p.oldPrice)*100)}%</strong> <del>${won(p.oldPrice)}</del>` : ''} <strong>${won(p.price)}</strong></div>
    <div class="shop-card-actions">${btn('장바구니',`type="button" data-shop-add="${p.id}" ${p.sold?'disabled':''}`)}
    ${btn(saved.includes(p.id) ? '♥' : '♡',`type="button" data-shop-save="${p.id}" aria-label="${esc(p.title)} 찜" aria-pressed="${saved.includes(p.id)}"`)}</div></div>
  </article>`).join('')}</div>`;
}

export function listing(params, state) {
  const group = params.get('group') || 'all';
  const sub = params.get('sub') || '';
  const query = params.get('q') || '';
  const brand = params.get('brand') || '';
  const sort = params.get('sort') || 'recommended';
  const inStock = params.get('stock') === '1';
  const rawInputPage = Number(params.get('page'));
  const maxPerPage = 12;
  const fetchUrl = (values) => { const copy = new URLSearchParams(params); Object.entries(values).forEach(([k,v])=> v ? copy.set(k,v) : copy.delete(k)); return '/shop?' + copy; };
  const groupFilters = taxonomy.find(([id])=>id===group)?.[2].split('|') ?? [];
  let list = products.filter(p=>(group==='all'||p.tags.includes(group)) && (!sub||p.sub.includes(sub)) && (!brand||p.brand===brand) && (!inStock||!p.sold));
  if(query) list = list.filter(p => query.trim().toLowerCase().split(/\s+/).every(t=>[p.title,p.description,p.brand,...p.tags,...p.sub].join(' ').toLowerCase().includes(t)));
  if(sort==='low') list.sort((a,b)=>a.price-b.price);
  if(sort==='high') list.sort((a,b)=>b.price-a.price);
  if(sort==='recent' || (sort==='recommended' && group==='new')) list.sort((a,b)=>b.id-a.id);
  const pageCount=Math.max(1,Math.ceil(list.length/maxPerPage));
  const page=Number.isInteger(rawInputPage) ? Math.min(Math.max(rawInputPage,1),pageCount) : 1;
  const heading=query ? '“'+query+'” 검색 결과' : sub || brand || groupLabels[group] || '상품 목록';
  const related = state.searches.filter(x=>x!==query).slice(0,5);
  return wrap(heading,`
    ${tabs([['/shop','전체',group==='all'&&!query], ...['best','new','sale'].map(key=>[shopUrl(key),groupLabels[key],group===key]), ...taxonomy.map(([key,label])=>[shopUrl(key),label,group===key])])}
    ${groupFilters.length ? tabs([[shopUrl(group),'전체',!sub],...groupFilters.map(s=>[shopUrl(group,s),s,sub===s])]) : ''}
    ${query && related.length ? `<div class="recent-search"><span>최근 검색어</span>${related.map(x=>link('/shop?q='+encodeURIComponent(x),x)).join('')} ${btn('지우기','type="button" data-shop-clear-search')}</div>` : ''}
    <div class="shop-toolbar"><strong>상품 ${list.length}개</strong><div><label><input type="checkbox" data-shop-stock ${inStock?'checked':''}> 품절 제외</label>
    <label><span class="sr-only">정렬</span><select data-shop-sort>${[['recommended','추천순'],['recent','신상품순'],['low','낮은 가격순'],['high','높은 가격순']].map(([v,l])=>`<option value="${v}" ${sort===v?'selected':''}>${l}</option>`).join('')}</select></label></div></div>
    ${list.length ? productCards(list.slice((page-1)*maxPerPage,page*maxPerPage),state.saved) : blank('조건에 맞는 샘플 상품이 없습니다.','/shop','전체 상품 보기')}
    ${pageCount>1 ? tabs(Array.from({length:pageCount},(_,i)=>[fetchUrl({page:i+1}),String(i+1),page===i+1])) : ''}
  `);
}

export function product(id, params, state) {
  const p = productById(id);
  if(!p) return wrap('상품을 찾을 수 없습니다',blank('다른 상품을 찾아보세요.'));
  const selected = params.get('tab') || 'intro';
  const feedback = state.reviews.filter(r=>r.id===p.id);
  const productQuestions = state.inquiries.filter(r=>r.product===p.id);
  const detailUrl = (tab) => '/product/'+p.id+(tab==='intro'?'':'?tab='+tab);
  const reviews = feedback.length ? feedback.map(r=>`<article class="shop-text-card"><strong>${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</strong><p>${esc(r.text)}</p></article>`).join('') : '<p class="shop-muted">아직 로컬 리뷰가 없습니다.</p>';
  const qnas = productQuestions.map(r=>`<article class="shop-text-card"><strong>${esc(r.subject)}</strong><p>${esc(r.text)}</p><small>로컬 문의 접수</small></article>`).join('');
  const panels = {
    intro:`<h2>상품 정보</h2><p>${esc(p.description)}</p><dl class="shop-specs"><dt>브랜드</dt><dd>${esc(p.brand)}</dd><dt>보관</dt><dd>${p.temp}</dd><dt>상품 구분</dt><dd>로컬 데모 상품</dd></dl>`,
    reviews:`<h2>상품 후기 (${feedback.length})</h2>${reviews}${form('review',`<input type="hidden" name="id" value="${p.id}"><label class="shop-field"><span>별점</span><select name="rating">${[5,4,3,2,1].map(i=>`<option value="${i}">${i}점</option>`).join('')}</select></label>${messageField('후기','text')}`,'후기 남기기')}`,
    questions:`<h2>상품 문의</h2>${qnas}${form('inquiry',`<input type="hidden" name="product" value="${p.id}">${field('제목','subject','상품 문의','text','maxlength="90"')}${messageField('문의 내용','text')}`,'문의 등록')}`,
    delivery:'<h2>배송·교환 안내</h2><p>일반 상품은 샘플 배송비가 적용됩니다. 데모 주문은 마이페이지에서 취소할 수 있습니다.</p>'+secondary('/shipping','배송 방법 보기'),
  };
  return wrap(p.title,`<div class="product-detail">${photo(p)}<div><p class="shop-kicker">${esc(p.brand)} · ${p.temp}</p><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p>
    <p class="detail-price">${p.oldPrice?`<del>${won(p.oldPrice)}</del> `:''}<strong>${won(p.price)}</strong></p>
    <form class="shop-form product-buy" data-shop-form="buy"><input type="hidden" name="id" value="${p.id}">
    <label class="shop-field"><span>수량</span><input aria-label="수량" type="number" name="quantity" min="1" max="99" value="1" required></label>
    <label class="shop-field"><span>상품 구분</span><select name="kind"><option value="${p.tags.includes('brand')?'brand':'normal'}">${p.tags.includes('brand')?'브랜드직송관':'일반'}</option><option value="gift">선물</option></select></label>
    ${p.tags.includes('subscription')?`<label class="shop-field"><span>배송 일정</span><select name="schedule"><option>매주 화요일</option><option>매주 목요일</option><option>격주 목요일</option></select></label>`:''}
    <div class="shop-action-row">${btn(p.sold?'품절':'장바구니',`name="mode" value="cart" type="submit" ${p.sold?'disabled':''}`)}${btn('바로 구매',`name="mode" value="checkout" type="submit" ${p.sold?'disabled':''}`,'primary')}${btn(state.saved.includes(p.id)?'♥ 찜함':'♡ 찜하기',`type="button" data-shop-save="${p.id}" aria-pressed="${state.saved.includes(p.id)}"`)}</div></form></div></div>
    ${tabs([['intro','상품 상세'],['reviews','상품 후기'],['questions','상품 문의'],['delivery','배송·교환']].map(([key,label])=>[detailUrl(key),label,key===selected]))}
    <section class="shop-panel">${panels[selected] || panels.intro}</section>`);
}

export const linesFor = (state, kind = '') => Object.entries(state.basket).map(([key,line])=>({key,...line,item:productById(line.id)})).filter(line=>line.item && (!kind || line.kind===kind));
export const bill = (lines, coupon = false) => {
  const items=lines.reduce((sum,l)=>sum+l.item.price*l.qty,0);
  const delivery=items>0 && items<40000?3500:0;
  const discount=coupon?Math.min(items,3000):0;
  return { items, delivery, discount, total:items+delivery-discount };
};
const totalBox = total => `<dl class="shop-specs"><dt>상품금액</dt><dd>${won(total.items)}</dd><dt>배송비</dt><dd>${won(total.delivery)}</dd><dt>할인</dt><dd>−${won(total.discount)}</dd><dt class="shop-total">결제 예정금액</dt><dd class="shop-total">${won(total.total)}</dd></dl>`;
const kinds = [['normal','일반'],['gift','선물'],['brand','브랜드직송관']];

export function cart(params,state) {
  const validKind = kinds.some(([key])=>key===params.get('tab'));
  const kind = validKind ? params.get('tab') : 'normal';
  const lines=linesFor(state,kind);
  const selected=lines.filter(l=>l.selected);
  const choices=tabs(kinds.map(([key,label])=>['/cart?tab='+key,label+' ('+linesFor(state,key).length+')',key===kind]));
  return wrap('장바구니',choices + (!lines.length ? blank('장바구니에 담긴 상품이 없습니다.') : `<div class="cart-layout"><div><div class="shop-toolbar"><label><input type="checkbox" data-select-kind="${kind}" ${selected.length===lines.length?'checked':''}> 전체 선택</label>${btn('선택 삭제',`type="button" data-delete-kind="${kind}"`)}</div>
    ${lines.map(l=>`<article class="cart-line"><input type="checkbox" data-line-select="${esc(l.key)}" aria-label="${esc(l.item.title)} 선택" ${l.selected?'checked':''}>${photo(l.item)}
    <div><strong>${link('/product/'+l.id,l.item.title)}</strong>${l.schedule?`<small>${esc(l.schedule)}</small>`:''}<p>${won(l.item.price*l.qty)}</p></div><label><span class="sr-only">수량</span><input type="number" min="1" max="99" value="${l.qty}" data-line-qty="${esc(l.key)}"></label>
    ${btn('삭제',`type="button" data-line-delete="${esc(l.key)}"`)}</article>`).join('')}</div>
    <aside class="shop-panel cart-totals"><h2>주문 요약</h2>${totalBox(bill(selected))}${selected.length?primary('/checkout?tab='+kind,'선택 상품 주문하기'):btn('선택 상품 주문하기','disabled','primary')}</aside></div>`));
}

export function checkout(params,state) {
  const kind=kinds.some(([key])=>key===params.get('tab'))?params.get('tab'):'normal';
  const lines=linesFor(state,kind).filter(l=>l.selected);
  if(!lines.length) return wrap('주문서',blank('주문할 상품을 먼저 선택해 주세요.','/cart?tab='+kind,'장바구니로'));
  return wrap('주문서',`<div class="cart-layout"><div><section class="shop-panel"><h2>주문 상품</h2><ul>${lines.map(l=>`<li>${esc(l.item.title)} · ${l.qty}개</li>`).join('')}</ul></section>
  <section class="shop-panel"><h2>${kind==='gift'?'선물 받는 분':'배송 정보'}</h2>
  ${form('checkout',`<input type="hidden" name="kind" value="${kind}">${field('받는 분 (가명)','name','예: 테스트 고객','text','maxlength="60" autocomplete="off"')}
  ${state.addresses.length ? `<label class="shop-field"><span>저장한 샘플 배송지</span><select data-checkout-address><option value="">직접 입력</option>${state.addresses.map(a=>`<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('')}</select></label>` : ''}
  ${field('샘플 배송지','address','예: 테스트 주소 1','text','maxlength="160" autocomplete="off"')}
  ${kind==='gift'?'<label class="shop-field"><span>선물 메시지 (선택)</span><textarea name="gift-message" maxlength="100"></textarea></label>':''}
  <label class="shop-field"><span>배송 방법</span><select name="shipping"><option>새벽배송</option><option>택배배송</option></select></label>
  <label><input type="checkbox" name="coupon" value="1" ${state.coupons.length?'':'disabled'}> 등록 쿠폰 적용 (3,000원)</label>
  <label><input type="checkbox" name="consent" required> 실제 결제 및 배송이 없는 테스트 주문임을 확인합니다.</label>`,'데모 주문하기')}</section></div>
  <aside class="shop-panel cart-totals"><h2>결제 예정</h2><div id="checkout-totals">${totalBox(bill(lines))}</div><p class="shop-muted">테스트 주소와 가명을 사용하세요.</p></aside></div>`,'실제 카드나 결제 정보를 입력하지 않습니다.');
}
export const checkoutTotal = (params,state,useCoupon) => totalBox(bill(linesFor(state,params.get('tab')||'normal').filter(l=>l.selected),useCoupon&&state.coupons.length>0));

export function care(path,params,state) {
  const key = path.split('/')[2];
  const group = careGroups.find(([id])=>id===key);
  const nav = tabs([['/care','식단추천',!key],...careGroups.map(([id,name])=>['/care/'+id,name,key===id]),['/lounge/lab','식단연구소'],['/lounge/letter','웰니스레터'],['/nutrition','무료영양진단']]);
  if(group) {
    const options = group[2].split('|');
    const choice = params.get('plan');
    return wrap(group[1],nav+`<p class="shop-callout">원본의 메뉴 구성을 재현한 화면입니다. 아래 상품은 질환별 검증을 거치지 않은 일반 샘플입니다.</p>
    ${tabs(options.map(value=>['/care/'+key+'?plan='+encodeURIComponent(value),value,value===choice]))}
    ${choice&&options.includes(choice)?`<h2>${esc(choice)}</h2>${productCards(products.filter(p=>p.tags.includes('care')),state.saved)}`
    :sectionGrid(options.map(value=>infoCard(value,'식단 유형 및 상품 목록 화면을 둘러보세요.','/care/'+key+'?plan='+encodeURIComponent(value))))}`,null,'식단관리');
  }
  return wrap('내 몸을 위한 추천 식단',nav+`<div class="care-hero"><p>GREATING MEAL CARE</p><h2>매일의 식사를<br>내 생활에 맞게</h2>${primary('/nutrition','맞춤 식단 추천 시작')}</div>
    ${sectionGrid(careGroups.map(([id,label,detail])=>infoCard(label,detail.split('|').slice(0,3).join(' · '),'/care/'+id)))}
    ${sectionGrid([infoCard('식단연구소','식단에 관한 이야기를 만나보세요.','/lounge/lab'),infoCard('웰니스레터','생활 속 식사 습관과 레시피.','/lounge/letter')])}`,null,'식단관리');
}

export function nutritionPage(state,params) {
  if(params.get('result')==='1' && state.recommendation) {
    const result = state.recommendation;
    return wrap('맞춤 식단 추천 결과',`<section class="shop-panel"><h2>${esc(result.title)}</h2><p>${esc(result.summary)}</p>
    <p class="shop-muted">선택한 취향을 반영한 샘플 상품입니다. 건강 상태를 진단하거나 질환별 식사를 추천하지 않습니다.</p>
    ${secondary('/nutrition','다시 선택하기')} ${primary('/care','식단관리 홈')}</section>
    ${productCards(products.filter(p=>result.items.includes(p.id)),state.saved)}`);
  }
  return wrap('맞춤 식단 추천',`<section class="shop-panel"><h2>어떤 한 끼를 찾으세요?</h2>
    ${form('nutrition',`<label class="shop-field"><span>원하는 식사</span><select name="goal"><option>든든한 도시락</option><option>채소를 곁들인 한 끼</option><option>국이나 반찬</option></select></label>
    <label class="shop-field"><span>선호하는 맛</span><select name="taste"><option>담백한 맛</option><option>매콤한 맛</option></select></label>
    <label class="shop-field"><span>보관 방식</span><select name="storage"><option value="">상관없음</option><option>냉장</option><option>냉동</option></select></label>`,'샘플 식단 보기')}</section>`,
    '식사 취향을 선택하는 로컬 시연입니다. 의료 정보나 실제 건강정보를 입력할 필요가 없습니다.','식단관리');
}

export function content(path,params,state) {
  const [,root,key] = path.split('/');
  if(root==='events') {
    const e = campaigns.find(([id])=>id===key);
    if(e) return wrap(e[1],`<article class="shop-tile event-feature">${photo({photo:e[4]})}<div><h2>${esc(e[1])}</h2><p>${esc(e[2])}</p>${primary(shopUrl(e[3]),'관련 상품 보기')} ${e[0]==='welcome'?secondary('/coupon','샘플 쿠폰 등록'):''}</div></article>
      ${productCards(products.filter(p=>p.tags.includes(e[3])).slice(0,4),state.saved)}`);
    return wrap('기획전/이벤트',linkedTiles(campaigns.map(([id,label,desc,,img])=>[label,desc,'/events/'+id,img])));
  }
  if(root==='brands') {
    const brands=[...new Set(products.filter(p=>p.tags.includes('brand')).map(p=>p.brand))];
    const selected=params.get('name');
    return wrap(selected || '브랜드직송관',selected ? productCards(products.filter(p=>p.brand===selected),state.saved)
      :sectionGrid(brands.map(name=>infoCard(name,'브랜드가 직접 보내는 것으로 표시된 샘플 상품.','/brands?name='+encodeURIComponent(name)))));
  }
  if(root==='reviews') {
    return wrap('BEST 리뷰 라운지',state.reviews.length ? state.reviews.map(r=>`<article class="shop-text-card"><h2>${link('/product/'+r.id+'?tab=reviews',productById(r.id)?.title || '상품')}</h2><strong>${'★'.repeat(r.rating)}</strong><p>${esc(r.text)}</p></article>`).join('')
      : blank('로컬 상품 후기를 남기면 여기에도 표시됩니다.','/product/1?tab=reviews','상품 후기 쓰기'));
  }
  const article=articles.find(([id])=>id===key);
  const loungeNav=tabs([['/lounge','전체',!key],...articles.map(([id,label])=>['/lounge/'+id,label,id===key]),['/reviews','BEST 리뷰 라운지']]);
  if(article) return wrap(article[1],loungeNav+`<article class="shop-tile event-feature">${photo({photo:article[4]})}<div><h2>${esc(article[2])}</h2><p>${esc(article[3])}</p>
    ${btn(state.scraps.includes(key)?'♥ 보관함에 있음':'♡ 스크랩',`type="button" data-shop-scrap="${key}" aria-pressed="${state.scraps.includes(key)}"`)} ${secondary('/scrap','스크랩 보기')}</div></article>`,null,'라운지');
  return wrap('그리팅 라운지',loungeNav+linkedTiles(articles.map(([id,label,head,,img])=>[label,head,'/lounge/'+id,img])),null,'라운지');
}

export function support(path,params,state) {
  const key=path.split('/')[2] || 'help';
  const nav=tabs([['/help','고객센터',key==='help'],['/help/notice','공지사항',key==='notice'],['/help/faq','자주 하는 질문',key==='faq'],['/help/inquiry','1:1 문의',key==='inquiry'],['/help/feedback','고객의 소리',key==='feedback'],['/help/partners','제휴 문의',key==='partners'],['/shipping','배송안내']]);
  const faqGroup=params.get('topic')||'';
  const query=params.get('q')||'';
  const faqResult=faqs.filter(([group,q,a])=>(!faqGroup||faqGroup===group)&&(!query||(q+' '+a).includes(query)));
  const faqList=items=>items.map(([group,q,a])=>`<details class="shop-faq"><summary><span>${esc(group)}</span> ${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
  if(key==='notice') return wrap('공지사항',nav+faqList([['서비스','로컬 프로젝트 안내','실제 그리팅몰 서비스와 연결되지 않습니다.'],['배송','샘플 배송 정책','주문서에서 샘플 배송 방법과 배송비를 확인할 수 있습니다.']]),null,'고객센터');
  if(key==='faq') return wrap('자주 하는 질문',nav+form('faq',field('질문 검색','faq','배송, 주문, 쿠폰','search','maxlength="80"'),'검색')+
    tabs([['/help/faq','전체',!faqGroup],...faqs.map(([group])=>['/help/faq?topic='+encodeURIComponent(group),group,group===faqGroup])])+(faqResult.length?faqList(faqResult):'<p class="shop-muted">일치하는 질문이 없습니다.</p>'),query?'검색어: '+query:null,'고객센터');
  const labels={inquiry:'1:1 문의',feedback:'고객의 소리',partners:'제휴 문의'};
  if(labels[key]) {
    const existing=state.inquiries.filter(r=>r.kind===key);
    return wrap(labels[key],nav+`<section class="shop-panel"><h2>문의 남기기</h2>${form('inquiry',`<input type="hidden" name="kind" value="${key}">${field('제목','subject','제목','text','maxlength="90"')}${messageField('내용','text')}`,'로컬 문의 접수')}</section>
      <h2>접수 내역</h2>${existing.length?existing.map(row=>`<article class="shop-text-card"><strong>${esc(row.subject)}</strong><p>${esc(row.text)}</p><small>접수됨 · 로컬 저장</small></article>`).join(''):'<p class="shop-muted">접수 내역이 없습니다.</p>'}`,null,'고객센터');
  }
  return wrap('고객센터',nav+`<section class="shop-panel"><h2>그리팅이 도와드릴게요!</h2>${form('faq',field('궁금한 점을 검색해 보세요.','faq','배송, 주문, 쿠폰','search','maxlength="80"'),'검색')}</section>
    <h2>자주 묻는 질문 베스트</h2>${faqList(faqs.slice(0,4))}`,null,'고객센터');
}

export function shipping(state) {
  return wrap('새벽·택배 배송안내',`<div class="shop-info-grid"><article class="shop-info-card"><h2>새벽배송</h2><p>주소에 따라 주문서에서 배송 방법을 선택하는 화면을 시연합니다.</p></article><article class="shop-info-card"><h2>택배배송</h2><p>샘플 정책은 상품금액 4만원 이상 무료배송입니다.</p></article></div>
    <section class="shop-panel"><h2>샘플 배송지 조회</h2>${form('shipping',field('우편번호','zip','예: 06000','text','pattern="[0-9]{5}" inputmode="numeric" maxlength="5"'),'조회')}
    ${state.shipping?`<p class="shop-callout">${esc(state.shipping)}: ${/^(0[1-9]|1[0-9])/.test(state.shipping)?'새벽배송·택배배송 선택 가능':'택배배송 선택 가능'} (샘플 결과)</p>`:''}</section>`);
}

export function account(path,params,state) {
  const me=state.profile;
  const page=path.split('/')[1];
  const tab=path.split('/')[2]||'home';
  const nav=tabs([['/account','마이페이지',tab==='home'&&page==='account'],['/account/orders','주문 내역',tab==='orders'],['/account/address','배송지',tab==='address'],['/coupon','쿠폰등록',page==='coupon'],['/scrap','스크랩·찜',page==='scrap']]);
  if(page==='login'||page==='join') return wrap(page==='join'?'데모 회원가입':'데모 로그인',`<section class="shop-panel">
    <p>이 브라우저의 로컬 프로필입니다. 원본 계정, 비밀번호, 인증번호를 입력하지 않습니다.</p>
    ${me?`<p><strong>${esc(me.name)}</strong> 님으로 이용 중입니다.</p>${primary('/account','마이페이지로')} ${btn('로그아웃','type="button" data-shop-logout')}`
      :form('login',field('닉네임','name','예: 그리팅 체험 고객','text','maxlength="40" autocomplete="off"'),page==='join'?'로컬 회원 만들기':'로컬 프로필로 시작')}
    <p>${secondary(page==='join'?'/login':'/join',page==='join'?'로그인 화면':'회원가입 화면')} ${secondary('/help/faq?topic='+encodeURIComponent('회원'),'회원 이용 안내')}</p></section>`,null,'회원');
  if(page==='coupon') return wrap('쿠폰등록',nav+`<section class="shop-panel"><h2>쿠폰 번호 등록</h2><p>체험 코드: <code>GREETING3000</code></p>
      ${form('coupon',field('쿠폰 번호','code','쿠폰 번호','text','maxlength="32" autocomplete="off"'),'등록')}
      <h3>등록한 쿠폰</h3>${state.coupons.length?'<p>그리팅 로컬 3,000원 쿠폰 · 주문서에서 적용 가능</p>':'<p>사용 가능한 쿠폰이 없습니다.</p>'}</section>`,null,'회원');
  if(page==='scrap') return wrap('스크랩·찜',nav+`<h2>찜한 상품</h2>${state.saved.length ? productCards(products.filter(p=>state.saved.includes(p.id)),state.saved) : blank('찜한 상품이 없습니다.')}
      <h2>스크랩한 콘텐츠</h2>${state.scraps.length?linkedTiles(articles.filter(([id])=>state.scraps.includes(id)).map(([id,label,head,,img])=>[label,head,'/lounge/'+id,img])):blank('스크랩한 콘텐츠가 없습니다.','/lounge','라운지 둘러보기')}`,null,'회원');
  if(tab==='orders') {
    const orderId=params.get('id');
    const orders=orderId?state.orders.filter(o=>o.id===orderId):state.orders;
    return wrap('주문 내역',nav+(orders.length?orders.map(o=>`<article class="shop-text-card"><div class="shop-toolbar"><h2>${link('/account/orders?id='+o.id,o.id)}</h2><strong>${o.cancelled?'취소됨':'데모 주문 접수'}</strong></div>
      <p>${esc(o.date)} · ${esc(o.shipping)} · ${won(o.total)}</p>${o.giftMessage?`<p>선물 메시지: ${esc(o.giftMessage)}</p>`:''}<ul>${o.products.map(p=>`<li>${esc(p.title)} · ${p.qty}개</li>`).join('')}</ul>
      ${o.cancelled?'':btn('데모 주문 취소',`type="button" data-order-cancel="${o.id}"`)}</article>`).join(''):blank('표시할 로컬 주문이 없습니다.','/shop','쇼핑 계속하기')),null,'회원');
  }
  if(tab==='address') return wrap('배송지',nav+`<section class="shop-panel"><h2>샘플 배송지 추가</h2>${form('address',field('배송지 별명','name','예: 테스트 집','text','maxlength="40"')+field('샘플 주소','address','테스트용 주소','text','maxlength="160"'),'추가')}</section>
    ${state.addresses.map(a=>`<article class="shop-text-card"><strong>${esc(a.name)}</strong><p>${esc(a.address)}</p>${btn('삭제',`type="button" data-address-delete="${a.id}"`)}</article>`).join('')}`,null,'회원');
  return wrap('마이페이지',nav+`<section class="shop-panel"><h2>${me?esc(me.name)+' 님':'로컬 이용 내역'}</h2>
    <p>주문, 쿠폰, 배송지와 찜한 상품을 이 브라우저에서 관리합니다.</p>${me?btn('로그아웃','type="button" data-shop-logout'):primary('/login','데모 로그인')}</section>`,null,'회원');
}
