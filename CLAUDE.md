# CLAUDE.md

이 저장소는 "지도 중심 점심 회식 장소 투표" 한 페이지 웹앱의 소스입니다.
이 소스를 바탕으로 비슷한 페이지를 만들 때 아래 순서를 **반드시 먼저, 묻지 않아도 자동으로** 수행하세요.
아키텍처 규칙은 `AGENTS.md`를 함께 읽으세요.

## 0. 작업을 시작하면 가장 먼저 할 일 (지도 API 연결)

새 페이지 작업 요청을 받으면 다른 코드를 고치기 전에 아래 1~6을 순서대로 진행합니다.
사용자만 할 수 있는 단계(1, 2)는 사용자에게 안내하고 값을 받은 뒤 다음으로 넘어갑니다.

1. **카카오 JavaScript 키 받기**
   - 사용자에게 안내: https://developers.kakao.com → 내 애플리케이션 → 애플리케이션 추가 → 앱 키의 **JavaScript 키** 복사.
   - REST API 키, Admin 키는 사용하지 않습니다. 받지도 저장하지도 마세요.
2. **도메인 등록과 지도 사용 설정** (사용자에게 안내)
   - 앱 설정 → 플랫폼 → Web → 사이트 도메인에 서비스할 주소를 모두 등록
     (예: `http://localhost:8080`, 배포 주소 `https://<배포-도메인>`).
   - 제품 설정 → 카카오맵 → 사용 설정 **ON**. 꺼져 있으면 SDK가 로드되어도 지도가 뜨지 않습니다.
   - 등록되지 않은 주소에서는 지도 대신 "지도를 불러오지 못했어요" 안내가 표시됩니다. 이는 정상적인 실패 처리입니다.
3. **키 교체**
   - `src/lib/kakao.ts`의 `KAKAO_KEY` 값을 새 JavaScript 키로 바꿉니다.
     (이 키는 브라우저에 노출되는 공개 키이며 도메인 제한으로 보호됩니다. 기존 값은 원본 서비스 도메인 전용이라 새 사이트에서는 동작하지 않습니다.)
   - SDK 주소의 `autoload=false&libraries=services`는 유지합니다. Places 검색(`findPlace`)이 `services` 라이브러리를 씁니다.
4. **장소 데이터 교체**
   - `src/lib/restaurants.ts`의 `ORIGIN`(출발지 좌표)과 `RESTAURANTS`(후보 목록)를 새 내용으로 바꿉니다.
   - 좌표는 카카오맵에서 확인한 WGS84 위도/경도를 씁니다. `ChoiceId` 유니온도 함께 수정합니다.
5. **도보 경로 1회 계산 후 하드코딩**
   - 런타임에 경로 API를 호출하지 않습니다. 개발 중 한 번만 계산해 `src/lib/routes.ts`에 저장합니다.
   - 계산 방법(OSRM foot, 좌표 순서는 `경도,위도`):
     ```
     curl "https://routing.openstreetmap.de/routed-foot/route/v1/foot/<출발경도>,<출발위도>;<경유경도>,<경유위도>;<도착경도>,<도착위도>?overview=full&geometries=geojson"
     ```
   - 응답의 `routes[0].geometry.coordinates`(`[경도, 위도]`)를 `[위도, 경도]`로 뒤집어 `path`에,
     `routes[0].distance`(미터, 반올림)를 `distance`에, `Math.round(distance / 70)`을 `minutes`에 넣습니다.
   - `via`에 넣은 경유 좌표는 `path` 안에 그대로 포함되어야 합니다(`src/test/restaurant-routes.test.ts`가 검사).
6. **확인**
   - `bun install` → `bun run dev` 후 등록한 주소로 접속해 지도, 번호 핀, 핀 클릭 시 경로 애니메이션과 상세 패널을 확인합니다.
   - `bunx vitest run`으로 테스트를 돌립니다. 후보 id와 가격을 바꿨다면 관련 테스트의 기대값도 새 요구사항에 맞게 고칩니다.

## 1. 투표 저장소 연결 (지도 다음 단계)

- 투표는 Supabase(Postgres)에 저장됩니다. `.env.example`을 `.env`로 복사해 새 프로젝트 값으로 채웁니다.
- 스키마와 함수는 `drizzle/migrations/*.sql`을 번호 순서대로 적용합니다
  (`votes`, `vote_counts`, `cast_vote`, `my_vote`). 후보 id를 바꾸면 `choice` CHECK 제약과 함수 안의 허용 목록도 새 id로 고친 마이그레이션을 추가합니다.
- 투표는 한 기기당 한 번이며 변경할 수 없습니다. `cast_vote`는 `INSERT ... ON CONFLICT DO NOTHING`으로 이를 보장합니다.
- 테스트나 확인 과정에서 실제 투표를 제출하지 마세요. SQL 검증은 `src/test/first-vote.test.ts`처럼 격리된 PGlite에서 합니다.

## 2. 파일 안내

| 파일                                                                                     | 역할                                                |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `src/lib/kakao.ts`                                                                       | 카카오 SDK 로딩, Places 검색 (브라우저 전용)        |
| `src/components/VenueMap.tsx`                                                            | 지도, 번호 핀, 출발 핀, 경로 애니메이션             |
| `src/lib/map-fit.ts`                                                                     | 지도 영역 맞춤(최소 300m, 줌 3~14, 여백 방어)       |
| `src/lib/restaurants.ts`                                                                 | 출발지와 후보 데이터                                |
| `src/lib/routes.ts`                                                                      | 미리 계산한 도보 경로                               |
| `src/components/HeaderVoting.tsx`, `src/lib/voting-state.ts`, `src/lib/voter-session.ts` | 헤더 투표 UI와 상태                                 |
| `src/routes/index.tsx`                                                                   | 페이지 레이아웃(헤더, 이용 안내, 지도, 상세 패널)   |
| `src/styles.css`                                                                         | 디자인 토큰(색, 그라데이션, 그림자), 지도 핀 스타일 |

## 3. 지켜야 할 규칙

- 화면 문구는 한국어. 구분 기호로 가운데점은 쓰지 않습니다.
- 색은 `src/styles.css`의 토큰만 사용하고 컴포넌트에 색을 직접 쓰지 않습니다.
- `window`, `document`를 쓰는 코드는 effect나 이벤트 핸들러 안에서만 실행합니다(SSR).
- 스택: TanStack Start v1, React 19, Vite 7, Tailwind CSS v4, shadcn/ui.
