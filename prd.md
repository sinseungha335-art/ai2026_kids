# PRD: 전국 어린이 보호구역 지도 애플리케이션

## 1. 프로젝트 개요 (Overview)
본 프로젝트는 `전국어린이보호구역표준데이터.csv` 데이터를 활용하여 전국 어린이 보호구역의 위치, 시설 종류, CCTV 설치 여부 등의 정보를 직관적으로 시각화하고 검색·필터링할 수 있는 웹 기반 지도 애플리케이션을 구축하는 것을 목표로 합니다.

---

## 2. 핵심 요구사항 (Core Requirements)

### 2.1 지도 및 마커 시각화 (Map & Marker Visualization)
- **위치 표기**: CSV 데이터의 `위도` 및 `경도` 좌표를 기반으로 지도 위에 마커를 표시합니다.
- **CCTV 설치 여부 구분**:
  - **CCTV 설치 (Y)**: 파란색(Blue) 마커
  - **CCTV 미설치 (N)**: 빨간색(Red) 마커
- **대용량 마커 성능 최적화**: 
  - 전국 14,000여 개의 보호구역 데이터를 원활하게 렌더링하기 위해 **마커 클러스터링(Marker Clustering)** 기술을 적용합니다.

### 2.2 사이드바 및 필터링 시스템 (Sidebar & Filters)
- **시설종류 필터**: 어린이집, 초등학교, 유치원, 특수학교 등 시설 종류별 필터링 기능 제공
- **CCTV설치여부 필터**: 전체 / 설치(Y) / 미설치(N) 필터링
- **검색 기능**: 대상시설명 및 주소 키워드 실시간 검색
- **통계 요약**: 
  - 현재 보기/필터 기준 전체 보호구역 수
  - CCTV 설치 장소 수 (파란색) 및 미설치 장소 수 (빨간색)
  - CCTV 설치 비율 (%)

### 2.3 마커 클릭 팝업 (Marker Popup)
- 마커 클릭 시 해당 보호구역의 상세 정보를 담은 팝업(Popup)을 표시합니다.
- **필수 포함 항목**:
  1. **대상시설명**: (예: 리틀킹어린이집)
  2. **주소**: 소재지도로명주소 (없을 경우 소재지지번주소)
  3. **보호구역도로폭**: (예: 12m 또는 미기재 시 '정보 없음')
  4. **관할경찰서명**: (예: 이천경찰서)
  5. *(추가)* CCTV 설치여부 및 설치대수 상태 태그

---

## 3. 데이터 처리 및 기술 스택 (Tech Stack & Data Pipeline)

### 3.1 기술 스택
- **Frontend**: HTML5, Vanilla CSS3 (Modern Glassmorphism & Sleek Dark/Light Theme), Vanilla JavaScript (ES6+)
- **Map Library**: Leaflet.js, Leaflet.markercluster (OpenStreetMap 타일 서버 활용)
- **Data Preprocessing**: PowerShell / Python 스크립트를 통한 CP949 CSV ➔ UTF-8 JSON 데이터 사전 변환

### 3.2 데이터 파이프라인
1. 원본 CSV(`전국어린이보호구역표준데이터.csv`, CP949 인코딩, ~14,648행) 추출
2. UTF-8 인코딩의 경량화된 JSON 파일(`data.json`) 생성
3. 웹 앱 시작 시 `data.json`을 비동기(fetch)로 로드하여 즉각적인 타일링 및 클러스터링 제공

---

## 4. UI/UX 디자인 명세 (Design Specifications)

- **레이아웃**:
  - **Left Sidebar**: 필터 옵션(시설종류, CCTV여부), 검색창, 요약 통계 카드, 목록 미리보기
  - **Main Screen**: 화면 전체를 차지하는 Interactive Map (Zoom, Pan, Cluster counter)
- **디자인 스타일**:
  - 세련된 둥근 모서리(Border-radius: 12px) 및 그림자 효과
  - CCTV 설치(파란색 `#2563eb`), 미설치(빨간색 `#ef4444`) 직관적 컬러 팔레트
  - 반응형 디자인 (모바일 및 데스크톱 호환)

---

## 5. 단계별 개발 계획 (Implementation Steps)

1. **데이터 변환 Script 작성 및 실행**: `convert_csv_to_json.ps1` 작성하여 CP949 CSV ➔ `data.json` 변환
2. **기본 웹 앱 구조 생성**: `index.html`, `styles.css`, `app.js`
3. **Leaflet 지도 및 클러스터링 통합**: OpenStreetMap 및 Leaflet MarkerCluster 연동
4. **마커 색상 구분 및 팝업 구현**: CCTV Y(파란색), N(빨간색) 커스텀 마커 icons & Popup template
5. **사이드바 필터링 & 검색 기능 연동**: 동적 이벤트 리스너 추가 및 통계 카운터 갱신
6. **디자인 폴리싱 & 성능 검증**: 대용량 로딩 속도, UI 인터랙션 검증
