# Compose Material 3 Button Playground MVP

로컬 기술 검증용 프로젝트입니다. Next.js의 React 옵션을 같은 origin의 iframe으로 전달하고, 실제 Compose Multiplatform Material 3 `Button`을 Kotlin/Wasm으로 렌더링합니다. 임의 Kotlin 실행, 서버 컴파일, 데이터베이스는 없습니다.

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
node scripts/sync-compose-preview.mjs
npm run dev
```

http://127.0.0.1:3000/internal/compose-poc 에서 확인합니다. Gradle 배포 디렉터리는 build/dist/wasmJs/productionExecutable입니다. npm 빌드는 Gradle과 독립적입니다.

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

## 배포 전 정리

개발 서버를 중단하고 아래 순서로 실행합니다. sync는 marker와 파일 해시를 검사하며 사용자 파일이 섞이면 교체나 제거를 거부합니다. public 파일은 직접 서빙되므로 로컬 산출물이 남은 작업 트리를 배포하지 마세요.

```powershell
node scripts/sync-compose-preview.mjs --remove
node scripts/sync-compose-preview.mjs --check-absent
npm run build
```

production 빌드 42개 페이지 생성과 내부 페이지 및 iframe의 404를 확인했습니다. 공개 전에는 CI 산출물 관리, 호스팅 한도, application/wasm MIME, 압축과 캐시, 공개 페이지 canonical 및 iframe noindex를 실제 환경에서 확인해야 합니다.
