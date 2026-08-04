# 구현 계획서 (Implementation Plan) - 전국 어린이 보호구역 지도 앱

## 1. 데이터 변환 (CP949 CSV ➔ UTF-8 JSON)
- **파일**: `convert_csv_to_json.ps1`
- **역할**: 원본 `전국어린이보호구역표준데이터.csv` (CP949)를 파싱하여 웹 브라우저 호환 UTF-8 `data.json`으로 변환
- **추출 필드**:
  - `id`: 고유 식별자 Index
  - `name`: `대상시설명`
  - `type`: `시설종류` (어린이집, 초등학교, 유치원 등)
  - `address`: `소재지도로명주소` (없으면 `소재지지번주소`)
  - `lat`: `위도` (Float)
  - `lng`: `경도` (Float)
  - `cctv`: `CCTV설치여부` ("Y" / "N")
  - `cctvCount`: `CCTV설치대수`
  - `width`: `보호구역도로폭`
  - `police`: `관할경찰서명`

## 2. 프론트엔드 웹 앱 구축
- **HTML (`index.html`)**:
  - Leaflet CSS 및 Leaflet.markercluster CSS/JS 라이브러리 연동
  - 레이아웃: 좌측 패널 (사이드바 - 통계, 검색, 시설종류 필터, CCTV설치여부 필터), 우측 전체 화면 지도 (`#map`)
- **CSS (`styles.css`)**:
  - 세련된 다크/라이트 하이브리드 UI (Glassmorphism, Vibrant Blue & Red accent)
  - CCTV Y (파란색 `#2563eb`), CCTV N (빨간색 `#ef4444`) 커스텀 핀 마커 및 클러스터 스타일
  - 가독성 높은 팝업(Popup) 카드 디자인
  - 반응형 사이드바 접기/열기 버튼 지원
- **JavaScript (`app.js`)**:
  - Leaflet Map 생성 및 타일 레이어(CartoDB / OpenStreetMap) 설정
  - MarkerClusterGroup 객체 생성 및 ~14,600개 데이터 클러스터링 로딩
  - 마커 색상 구분:
    - CCTV Y ➔ Blue SVG Pin Icon
    - CCTV N ➔ Red SVG Pin Icon
  - 마커 클릭 팝업 이벤트:
    - 대상시설명, 주소, 보호구역도로폭, 관할경찰서명, CCTV 정보 렌더링
  - 사이드바 다단계 필터링 Engine:
    - 시설종류 동적 항목 생성 및 체크박스 필터링
    - CCTV설치여부 (전체 / Y / N) 필터링
    - 검색어(시설명, 주소) 필터링
  - 통계 요약 카드 동적 연동 (총 수량, CCTV 설치 수, 미설치 수, 설치율 %)

## 3. 검증 및 테스트
- `data.json` 데이터 유효성 및 건수 검증
- 로컬 웹 서버 실행 후 웹 앱 동작 확인
  - 파란색/빨간색 마커 분구 및 마커클러스터링 작동 여부
  - 필터링 변경 시 지도 마커 및 통계 갱신 확인
  - 팝업 클릭 시 필수 4개 정보 정확성 확인
