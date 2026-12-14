# Compose Material 3 Button Playground MVP

일생가 개발 도구의 공통 미리보기입니다. Next.js의 React 옵션을 같은 origin의 iframe으로 전달하고, 실제 Compose Multiplatform Material 3 `Button`을 Kotlin/Wasm으로 렌더링합니다. 임의 Kotlin 실행, 서버 컴파일, 데이터베이스는 없습니다.

## 버전 및 빌드

| 항목 | 검증한 버전 |
| --- | --- |
| 실행 JDK | Oracle JDK 25.0.3 |
| Gradle Wrapper | 9.3.0 |
| Kotlin / Compose Compiler plugin | 2.3.21 / 2.3.21 |
| Compose Multiplatform / Material 3 | 1.9.3 / 1.9.0 |
| Target | wasmJs browser executable |
| Next.js / React | 기존 16.3.1 / 19.2.8 유지 |
| Node.js / npm | 22.17.0 / 10.9.2 |
| Android 생성 코드 검증 | Material 3 1.4.0, Kotlin 2.3.21, AGP 9.0.0 |

JDK 25 실행을 지원하는 Gradle과 Kotlin의 지원 범위를 맞추고, 실제 배포용 Wasm 컴파일과 브라우저 렌더링까지 확인한 조합입니다. Gradle 자체 내장 Kotlin 버전은 프로젝트 Kotlin plugin 버전과 다릅니다. JDK 21, 전역 Kotlin/Gradle 설치, 전역 환경 변수 변경은 필요하지 않습니다.

- [Gradle 9.3 호환성](https://docs.gradle.org/9.3.0/userguide/compatibility.html)
- [Kotlin Multiplatform 호환성](https://kotlinlang.org/docs/multiplatform/multiplatform-compatibility-guide.html)
- [Compose 1.9 변경 사항](https://kotlinlang.org/docs/multiplatform/whats-new-compose-190.html)

## 로컬 실행

기존 Next.js 의존성이 준비된 저장소 루트에서 PowerShell로 실행합니다. 필요하면 현재 프로세스의 JAVA_HOME에 기존 JDK 25 경로를 지정하세요.

```powershell
.\compose-preview\gradlew.bat -p compose-preview --version
.\compose-preview\gradlew.bat -p compose-preview wasmJsBrowserDistribution
npm run compose:local
npm run dev
```

http://127.0.0.1:3000/developer/compose/button 에서 확인합니다. Gradle 배포 디렉터리는 build/dist/wasmJs/productionExecutable입니다. npm 빌드는 Gradle과 독립적입니다.

## 동작과 확장

- data/compose/button.ts의 기본 상태는 Button, 활성, light입니다. React가 원문을 소유하고 preview-text.ts가 미리보기에서만 ASCII 인쇄 문자와 줄바꿈 외의 코드 포인트를 ?로 대체합니다. 추가 폰트 다운로드는 없습니다.
- lib/compose/options.ts의 previewRegistry에서 컴포넌트별 검증과 복사를 연결합니다. 현재 button만 등록되어 있습니다. 새 컴포넌트에는 전용 UI와 생성기, 자식 bridge 검증과 Kotlin 모델·렌더링 분기가 필요합니다.
- PreviewFrame과 PreviewSession은 고정 iframe에서 동일 origin/source, protocolVersion 2, sessionId/requestId/revision을 검사합니다. JSON 최대 4096 UTF-16 단위, 텍스트 최대 120입니다. HELLO는 1.5초 간격 20회, 적용 응답은 10초 제한입니다. READY 이전에는 최신 옵션을 보관합니다. APPLIED는 상태 수신을 의미합니다.
- ButtonPreview.kt는 Button, OutlinedButton, TextButton, ElevatedButton, FilledTonalButton을 렌더링합니다. 미설정은 종류별 기본값, none은 명시적 null입니다. 색상은 #AARRGGBB, 크기는 dp, 글자는 sp입니다. 지정한 elevation은 기본 상태에 적용됩니다. 사용자 지정 아이콘 색은 비활성 상태에도 유지됩니다.
- Add, Check, Close는 이 프로젝트에서 직접 선으로 그린 벡터입니다. 외부 아이콘이나 폰트 라이선스가 필요하지 않습니다. 생성기 내 ButtonGlyph와 Kotlin 렌더러의 도형을 함께 관리하세요.
- Android 앱의 MaterialTheme 안에서 GeneratedButton을 호출합니다. 테마 선택은 미리보기 전용입니다. 글꼴, 그림자, 글자 굵기 및 화면 제약에 따라 Android와 다르게 보일 수 있습니다. 큰 고정 크기는 좁은 미리보기 영역에서 제한됩니다.

## 검증

```powershell
node --experimental-strip-types --test lib/*.test.mjs lib/compose/*.test.mjs scripts/sync-compose-preview.test.mjs
npm run lint
node node_modules/typescript/bin/tsc --noEmit --incremental false
git diff --check
```

개발 서버를 실행한 상태에서 별도 터미널로 검사합니다. COMPOSE_BROWSER로 Edge 실행 파일을 지정할 수 있습니다. 클립보드 검사는 기존 텍스트를 저장했다 복구합니다. 임시 브라우저 프로필을 사용하며 build/browser-check 아래 결과는 매 실행 시 덮어씁니다.

```powershell
node scripts/check-compose-browser.mjs
$env:COMPOSE_BENCH='1'
node scripts/check-compose-browser.mjs
Remove-Item Env:COMPOSE_BENCH
```

2026-12-13에 계산기 175개와 Compose 및 동기화 42개가 통과했습니다. Chrome 159.0.8154.58, Edge 159.0.4402.55에서 5종 전환과 사용자 지정, 다크 비활성, Space 체크박스, 코드 및 import 복사, 초기화, 모바일 폭 390px, Wasm 차단 중 코드 생성, 홈에서 미리보기 요청 없음 확인. Firefox, Safari, 실기기, 스크린리더 및 모든 옵션 조합은 미검증입니다.

Android 검증에는 기존 임시 Android library 프로젝트가 필요합니다. 저장소에는 SDK나 임시 프로젝트가 포함되지 않습니다. AGP 9.0.0, Kotlin Android plugin 2.3.21 apply false, Compose Compiler 2.3.21, compose 활성화, compileSdk 37, minSdk 23, buildTools 36.0.0, JVM 17, Android Material 3 1.4.0을 사용했습니다.

```powershell
node --experimental-strip-types scripts/generate-compose-samples.mjs
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
.\compose-preview\gradlew.bat -p "$env:TEMP\ilsengga-android-verification" compileDebugKotlin
```

스크립트는 위 임시 프로젝트의 src/main/kotlin/mvp/Example0.kt부터 Example19.kt까지 재생성합니다. 각각 별도 package 아래 생성 결과 그대로 컴파일했습니다. 20종 성공, AGP 테스트 범위(36.1) 초과와 SDK XML 버전 경고가 있었습니다. Android 기기 실행은 미검증입니다.

## Chrome 측정

Windows 로컬 Next dev, headless Chrome, 1280px, 속도 제한 없이 각 5회 중앙값입니다. 첫 방문은 HTTP 캐시 삭제 후, 재방문은 같은 프로필에서 빈 페이지를 거쳐 다시 열었습니다. 이전 배포물 측정 중에는 Gradle도 실행되어 시간 비교에 부하 차이가 있습니다.

| 지표 | 기존 Wasm | 폰트 제거 직후 | 최종 MVP |
|---|---:|---:|---:|
| 배포 raw bytes | 39,414,655 | 12,254,813 | 12,324,934 |
| 폰트 bytes | 27,076,964 | 0 | 0 |
| Wasm bytes | 10,049,854 | 9,981,654 | 10,050,874 |
| cold transfer bytes | 27,492,797 | 3,885,113 | 3,907,120 |
| warm transfer bytes | 1,800 | 1,200 | 1,200 |
| READY cold/warm ms | 6648 / 3834 | 2288 / 1316 | 2136 / 1342 |
| 화면 캡처 완료 cold/warm ms | 7015 / 4158 | 2678 / 1633 | 2511 / 1730 |

transfer는 iframe 하위 리소스의 Resource Timing transferSize 합입니다. HTML과 부모 페이지는 제외됩니다. warm에는 캐시 재검증 비용이 포함됩니다. READY는 iframe 시작 기준이며 화면에 표시되는 React 연결 기준 시간과 다릅니다. APPLIED 이후 캡처 완료 시각은 화면 확인의 상한으로만 사용합니다. 최초 픽셀 시각은 측정하지 않았습니다.

## 공개 빌드와 초기 비공개 상태

일반 npm run build는 다운로드나 Gradle 실행을 하지 않습니다. 준비된 버전 디렉터리가 없는 깨끗한 checkout에서는 개발 도구 페이지가 404이고 홈, Header, sitemap에도 표시되지 않습니다. 공개 경로는 /developer, /developer/compose, /developer/compose/button입니다. 이전 내부 경로는 제거했습니다.

로컬에서 JDK 25로 위의 Gradle 명령과 npm run compose:local을 실행한 뒤 아래 명령을 사용합니다. 준비 이후 서버를 새로 시작해야 합니다.

```powershell
npm run build
npm run start -- -p 3001
```

다른 창에서 검사합니다.

```powershell
node scripts/check-developer-pages.mjs
$env:COMPOSE_TEST_URL="http://127.0.0.1:3001"
node scripts/check-compose-browser.mjs
node --experimental-strip-types --test lib/*.test.mjs lib/compose/*.test.mjs scripts/*.test.mjs
```

서버를 종료하고 node scripts/sync-compose-preview.mjs --remove 실행 후 다시 일반 빌드하고 서버를 시작하면 node scripts/check-developer-pages.mjs --hidden 으로 최초 배포 상태를 검사할 수 있습니다. 기존 sync의 무인자 모드는 구형 고정 경로용이므로 공개 준비에는 사용하지 마세요.

## 자동 배포

Vercel의 Git 연동과 기본 프로젝트 설정을 유지합니다. Dashboard에 COMPOSE_RELEASE_SHA256을 등록하지 않습니다. vercel.json의 npm run build:vercel은 Release 검증과 설치에 성공해야 next build를 실행합니다.

1. main push마다 Prepare Compose release가 Node 24에서 소스 지문을 계산합니다. 경로 필터 없이 Vercel과 같은 sourceHash()를 사용합니다. compose-preview 아래 Gradle 설정 3개, gradlew, gradlew.bat, gradle/ 및 src/ 전체가 입력입니다. 새 빌드 입력이나 도구 버전이 결과를 바꾸면 지문에도 반영하세요.
2. 동일 지문의 게시 작업은 직렬화합니다. Node 22에서 기존 Release가 확인되면 파일을 검증하고 Gradle을 건너뜁니다. 최초 Linux Release는 scripts/compose-release-bootstrap.json으로 SHA-256을 고정합니다.
3. 새 지문이면 JDK 25와 Gradle로 빌드합니다. compose-src-<소스 지문> 태그의 Draft에 preview.json.gz와 preview.sha256을 올리고 GitHub가 반환한 크기와 digest를 검사한 후 공개합니다. 익명 다운로드도 재검증합니다. 기존 공개 파일은 수정하지 않습니다.
4. Vercel은 해당 지문의 파일만 최대 10분 기다립니다. 임시 오류는 10초, 20초, 이후 30초 간격으로 재시도합니다. 체크섬, 소스, Wasm, HTML 검증 실패 시 배포를 중단합니다. 자동 커밋, Deploy Hook, 별도 PAT는 사용하지 않습니다.

게시 권한은 원본 저장소 main 작업에 한정합니다. 새 Release의 체크섬은 파일과 같은 출처이므로 저장소 쓰기 권한을 제한하고 가능하면 Immutable Releases를 사용하세요. GitHub Actions 정책에서 GITHUB_TOKEN의 contents 쓰기를 금지한 경우 게시할 수 없습니다.

### 최초 Preview

feature/compose-release-automation 브랜치를 push하면 읽기 전용 테스트와 Vercel Preview가 실행됩니다. 기존 Release를 재사용합니다. Vercel 로그에서 Node 24, 소스 지문, 설치 SHA-256과 /developer, /developer/compose, /developer/compose/button을 확인합니다. Preview에서 실제 렌더링과 일반 페이지 네트워크를 검사한 뒤 승인된 경우에만 main에 반영합니다.

다른 브랜치에서 새로운 Wasm 소스를 변경하면 공개 Release가 준비되기 전까지 Preview는 실패합니다. 신규 게시의 원격 사전 검증은 별도로 승인된 신뢰 브랜치 정책이나 격리 저장소가 필요합니다. 로컬에서는 node --test scripts/compose-publish.test.mjs로 모의 API를 검사합니다.

### 장애 복구

- GitHub Actions에서 실패한 실행의 커밋과 지문을 확인하고 원인을 해결한 뒤 Re-run failed jobs를 실행합니다. 현재 main은 Run workflow로도 다시 확인할 수 있습니다.
- 업로드 중단 시 Releases에서 미완성 Draft와 태그를 조사하세요. 자동화는 기존 파일을 덮어쓰지 않습니다. 공개된 파일이 손상되었다면 검증된 이전 배포를 유지하고 수정된 소스 지문으로 새 Release를 만드세요.
- 10분 초과 또는 공개 직후 다운로드 실패 시 파일 2개와 지문 일치를 확인한 후 Vercel Deployments에서 해당 커밋을 Redeploy합니다. 더 최신 배포가 있으면 오래된 커밋을 Production으로 승격하지 마세요. 실패한 빌드는 기존 Production을 교체하지 않습니다.
- 로컬 재현은 npm run build:vercel을 사용합니다. 기존 compose-<SHA-256> 형식만 Git Bash에서 COMPOSE_RELEASE_SHA256=<실제 해시> npm run build:release로 검사할 수 있습니다. 일반 npm run build는 다운로드하지 않습니다.

## 2026-12-13 로컬 검증

219개 테스트, lint, TypeScript, 두 상태의 production 빌드와 HTTP 검사 통과. Chrome 159 및 Edge 159에서 공개 경로, 미리보기·복사·옵션·모바일 폭, Space와 Tab, 홈·월급·스시·개발 목록의 미리보기 미요청 확인. 로컬 Wasm은 application/wasm, gzip, immutable, ETag 조건부 304를 확인했습니다. 실제 Actions, Release, Vercel CDN, Safari와 실기기는 별도 검증 대상입니다.
