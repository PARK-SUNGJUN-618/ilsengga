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

## 최초 공개 순서

1. Vercel 기존 Build Command가 기본 Next 빌드 또는 npm run build인지 확인합니다. COMPOSE_RELEASE_SHA256이 없는 상태에서 먼저 검토한 코드를 main에 반영합니다. 자동 배포는 비공개 상태로 끝납니다.
2. GitHub Actions에서 Prepare Compose release → Run workflow → main을 선택합니다. workflow_dispatch만 사용하며 push 자체로 실행되지 않습니다. JDK 25, Gradle Wrapper, Gradle 캐시를 사용해 빌드한 뒤 검증된 compose-candidate를 임시 보관합니다. contents 권한은 read이며 Release 생성이나 배포는 하지 않습니다.
3. 실행 기록의 전체 커밋 SHA를 확인합니다. Actions의 compose-candidate ZIP을 받아 빈 폴더에 풉니다. 아래 명령은 해당 폴더에서 실행합니다. GitHub CLI 인증과 저장소 쓰기 권한이 필요합니다. 로컬에서 별도로 만든 압축 파일의 해시를 대신 쓰지 마세요.

```powershell
$repo = "PARK-SUNGJUN-618/ilsengga"
$commit = Read-Host "Actions run commit SHA"
$digest = (Get-FileHash -Algorithm SHA256 -LiteralPath .\preview.json.gz).Hash.ToLowerInvariant()
if ((Get-Content .\preview.sha256 -Raw).Trim() -ne "$digest  preview.json.gz") { throw "Checksum mismatch" }
gh release create "compose-$digest" .\preview.json.gz .\preview.sha256 --repo $repo --target $commit --title "Compose $digest" --notes "Source $commit" --latest=false
$digest
```

4. 공개 Release가 생성된 뒤 동일 소스의 깨끗한 프로젝트 루트에서 아래 명령으로 공개 다운로드, SHA-256, 소스 일치, 파일 목록과 Wasm 검증을 수행합니다. 토큰 없는 다운로드가 성공해야 합니다.

```powershell
$env:COMPOSE_RELEASE_SHA256 = $digest
npm run build:release
npm run start -- -p 3001
```

5. 로컬 공개 검사가 통과한 뒤 Vercel 프로젝트 Settings → Environment Variables에서 COMPOSE_RELEASE_SHA256에 64자리 소문자 해시만 입력합니다. Preview와 Production 모두 준비한 뒤 Build and Deployment에서 Build Command를 npm run build:release로 지정합니다. 두 설정 사이에는 배포하지 마세요. Preview에서 동일 커밋을 먼저 검증한 뒤 해당 커밋을 Production으로 재배포합니다. 기존 Git 연동은 유지합니다. 공개 GitHub Release에는 별도 토큰이 필요 없습니다.
6. 원격에서 경로·메타데이터·압축·캐시·오류 처리를 다시 확인합니다. 실제 프로젝트 플랜별 빌드 및 전송 한도를 확인하세요. Vercel에서는 Gradle과 JDK가 필요하지 않습니다.

## 버전 교체와 복구

고정 주소는 github.com/PARK-SUNGJUN-618/ilsengga/releases/download/compose-<sha256>/preview.json.gz 입니다. 압축된 JSON에 파일별 base64와 소스 지문을 담습니다. 소스 지문은 Gradle 설정, Wrapper와 src의 파일명·내용을 기준으로 하며 텍스트 개행을 통일합니다. 소스맵 제외, 파일명 6개 허용, 다운로드 20MiB, 해제 JSON 32MiB, 실행 파일 합계 20MiB 제한은 프로젝트 자체 정책입니다. 이 한도는 호스팅 플랜과 별개입니다.

다음 Wasm 변경은 main 병합 전에 별도 브랜치에서 수동 워크플로를 실행하고 새 Release부터 준비합니다. 이전 pin과 새 소스가 일치하지 않는 Preview 빌드는 실패할 수 있습니다. Preview pin을 새 값으로 바꾸고 재검증한 후 다른 push를 잠시 멈춘 상태에서 Production pin 변경과 main 병합을 순서대로 진행합니다. 일반 데이터 변경은 기존 Release를 재사용합니다. 기존 해시의 파일은 교체하지 않습니다.

이전 페이지에서 이미 실행 중인 iframe은 계속 사용할 수 있지만 새 배포에 이전 버전 경로가 남지 않습니다. 늦게 요청한 파일이 404이면 새로고침으로 최신 페이지를 받습니다. 코드 생성은 미리보기 오류 중에도 유지됩니다. 새 빌드 실패 시 기존 정상 배포를 유지하고, 공개 후 문제가 생기면 Vercel에서 이전 정상 배포로 롤백한 뒤 소스와 pin을 함께 복구합니다.

## 2026-12-13 로컬 검증

219개 테스트, lint, TypeScript, 두 상태의 production 빌드와 HTTP 검사 통과. Chrome 159 및 Edge 159에서 공개 경로, 미리보기·복사·옵션·모바일 폭, Space와 Tab, 홈·월급·스시·개발 목록의 미리보기 미요청 확인. 로컬 Wasm은 application/wasm, gzip, immutable, ETag 조건부 304를 확인했습니다. 실제 Actions, Release, Vercel CDN, Safari와 실기기는 별도 검증 대상입니다.
