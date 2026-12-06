# 그리팅몰 화면 조사 및 구현 범위

2026-12-06 기준으로 사이드 패널 브라우저에서 공개 홈, 식단관리, 상품 상세, 장바구니, 고객센터와 식단 추천 화면을 열었습니다. 공개 홈의 링크에서 상위 및 하위 메뉴를 정리했습니다. 별도 Chrome 세션에서 REA 7.0.0의 `inspect-web-page`로 아래 16개 경로의 페이지 구조와 관찰 가능한 정보를 수집했습니다. 원본에 로그인하거나 원본 주문/결제를 만들지 않았습니다.

| 기능 | REA 관찰 경로 | 로컬 구현 |
| --- | --- | --- |
| 건강마켓 홈 | `/` | `/`: 배너, 바로가기, 상품·정기구독·라운지·브랜드·공지 |
| 식단관리 홈 | `/careMain` | `/care`: 질환맞춤, 건강식단, 간편식단, 식단연구소·웰니스레터 |
| 카테고리 | `/market/marketList?ctgryId=8478` | `/shop`: 상위 12개 카테고리와 하위 선택, 일부 하위 카테고리는 데모 상품 미등록 |
| 베스트 | `/best/bestList` | `/shop?group=best`: 샘플 인기 상품 |
| 할인 | `/market/saleList?ctgryId=50` | `/shop?group=sale`: 샘플 할인 상품 |
| 상품 상세 | `/market/marketDetail?itemId=102381` | `/product/5`: 상품 정보·후기·문의·배송, 찜, 수량 선택 |
| 기획전/이벤트 | `/display/promotionList` | `/events`: 3개 샘플 기획전과 연결된 상품 |
| 라운지 | `/story/storyMain` | `/lounge`: 샘플 콘텐츠·스크랩과 리뷰라운지 |
| 브랜드직송관 | `/market/brandMarketList` | `/brands`: 샘플 브랜드 및 브랜드별 상품 |
| 맞춤 식단 추천 | `/healthCare/careChatbot` | `/nutrition`: 식사 취향을 고르면 샘플 상품 표시 |
| 장바구니 | `/order/orderCart` | `/cart`: 일반·선물·브랜드직송 탭과 선택·수량·삭제 |
| 가입 | `/member/join/memberjoin` | `/join`: 인증 없는 브라우저 로컬 닉네임 프로필 |
| 고객센터 | `/serviceCenter/serviceCenterMain` | `/help`: FAQ·공지·문의·제휴 페이지 |
| FAQ | `/serviceCenter/faq` | `/help/faq`: 샘플 질문 검색 및 분류 |
| 쿠폰등록 | `/myPage/randomCouponRegist` | `/coupon`: 데모 쿠폰 등록 및 주문서 적용 |
| 배송안내 | `/spComn/checkAddress` | `/shipping`: 샘플 우편번호 규칙과 배송 방법 |

공개 메뉴에서 확인한 검색·신상품·정기구독·스크랩·레시피·리뷰·고객 문의는 로컬 앱에도 연결되어 있습니다. 원본의 회원 전용 주문서·마이페이지 동작은 확인할 수 없었으므로 `/checkout`과 `/account`에서 별도 로컬 흐름으로 재현했습니다. 원본과 같은 회원 전용 동작을 확인하려면 허용된 테스트 계정이 필요하며, 실제 연동에는 별도 테스트 API와 운영 규칙이 필요합니다.

REA 요약은 작업 폴더의 `.local/rea-public-pages.json`에 있습니다. 저장된 결과를 읽을 때 경로별 `operation`과 `evidence`를 확인할 수 있습니다. 공개 접근 경로의 관찰 결과는 실제 원본의 전체 상품·추천·배송·인증·결제 규칙을 보여주지 않습니다.
