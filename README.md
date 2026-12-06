# 그리팅몰 로컬 재구성

[그리팅몰](https://www.greating.co.kr/)의 공개 페이지와 주요 사용자 흐름을 참고해 만든 Vite 프로젝트입니다. 건강마켓과 식단관리를 분리하고, 상품 목록에서 상세·장바구니·주문서·주문 내역까지 이어지도록 구성했습니다. 상품, 프로모션, 식단과 사진은 시연 데이터입니다.

| 로컬 경로 | 사용할 수 있는 기능 |
| --- | --- |
| `/`, `/shop`, `/product/1` | 홈 배너·바로가기, 카테고리·검색·정렬·품절 제외, 상세·후기·문의·찜 |
| `/cart`, `/checkout`, `/account/orders` | 일반·선물·브랜드직송 탭, 수량·선택 조정, 배송비·쿠폰 계산, 데모 주문·취소 |
| `/care`, `/nutrition` | 식단 추천 메뉴·유형 탐색, 식사 취향 설문과 샘플 결과 |
| `/events`, `/lounge`, `/reviews`, `/brands` | 기획전, 레시피·매거진과 웰니스레터, 리뷰라운지, 브랜드 상품, 반찬 정기구독 |
| `/login`, `/join`, `/account`, `/coupon`, `/scrap` | 로컬 닉네임 프로필, 배송지, 체험 쿠폰 `GREETING3000`, 찜·스크랩 |
| `/help`, `/help/faq`, `/shipping` | 공지, FAQ 검색, 1:1 문의와 제휴·의견 접수, 샘플 배송 조회 |

장바구니, 주문 내역, 찜, 문의 등은 이 브라우저의 로컬 저장소에 남습니다. 기기나 브라우저 간에 공유되지 않습니다. 원본 계정 인증·실시간 상품 및 재고·결제·배송·영양진단은 연동하지 않았습니다. 원본 관찰 및 구현 범위는 [화면별 조사 기록](docs/site-coverage.md)에 있습니다.

## 실행

작업 폴더에서 다음 명령을 실행합니다.

```powershell
npm install
npm run dev
```

브라우저에서 [http://localhost:5173/](http://localhost:5173/)을 엽니다. 서버는 실행한 터미널에서 `Ctrl+C`로 종료합니다. 배포용 정적 파일이 필요하면 `npm run build`로 `dist/`를 생성할 수 있습니다.

## REA

REA 7.0.0과 호환 Node.js 22.23.4를 프로젝트 개발 의존성으로 고정했습니다. 현재 PC의 시스템 Node.js 20에서 처음 설치할 때 REA의 버전 경고가 표시될 수 있습니다. 설치가 끝나면 npm 스크립트는 프로젝트에 설치된 Node.js를 사용합니다.

```powershell
npm run rea -- --version
```

REA는 화면을 관찰하는 개발 도구이며 웹앱 실행에는 필요하지 않습니다. 이번 작업에서 16개 공개 접근 경로를 관찰했습니다. 같은 관찰을 다시 하려면 별도 Chrome 프로필을 사용합니다. 아래 예시는 Windows의 기본 Chrome 설치 경로를 사용합니다.

```powershell
$profile = Join-Path (Get-Location) '.local/rea-chrome'
Start-Process -FilePath 'C:/Program Files/Google/Chrome/Application/chrome.exe' -WindowStyle Hidden -ArgumentList @(
  '--headless=new',
  '--remote-debugging-address=127.0.0.1',
  '--remote-debugging-port=9226',
  ('--user-data-dir="' + $profile + '"'),
  'https://www.greating.co.kr/'
)
npm run --silent rea -- list-browser-targets http://127.0.0.1:9226 --json
npm run --silent rea -- inspect-web-page http://127.0.0.1:9226 TARGET_ID --observation-ms 1000 --include-accessibility-text --json
```

`TARGET_ID`는 목록에서 그리팅몰 탭의 `target_id`로 바꿉니다. 관찰이 끝나면 해당 Chrome 프로세스를 종료합니다.
