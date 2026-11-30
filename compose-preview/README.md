# Compose Material 3 Button PoC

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
- [웹 리소스와 폰트 preload](https://kotlinlang.org/docs/multiplatform/compose-web-resources.html)

## 로컬 실행 (저장소 루트, PowerShell)

기존 Next.js 의존성이 준비된 상태에서 실행합니다. JDK 25가 자동 탐색되지 않는 경우에만 현재 PowerShell 프로세스의 `JAVA_HOME`에 본인 PC의 기존 JDK 25 경로를 지정합니다. 시스템 설정은 변경하지 않습니다.

```powershell
node scripts/prepare-compose-fonts.mjs
.\compose-preview\gradlew.bat -p compose-preview --version
.\compose-preview\gradlew.bat -p compose-preview wasmJsBrowserDistribution
node scripts/sync-compose-preview.mjs
npm run dev
```

확인 URL: http://127.0.0.1:3000/internal/compose-poc

`--version` 출력의 Launcher/Daemon JVM이 25인지 확인하세요. 최초 빌드에는 공식 Gradle/Kotlin/Compose/Node 도구 다운로드가 발생합니다. Next.js의 `npm run build`는 Gradle이나 폰트 다운로드를 실행하지 않습니다.

폰트는 Noto CJK Sans2.004와 Noto Color Emoji v2.047의 공식 고정 URL에서 받습니다. 다운로드 스크립트는 SHA-256과 바이트 수를 검사합니다. 바이너리는 `src/commonMain/composeResources/font/`에만 저장하며 Git에서 제외합니다. 배포물에는 두 라이선스 텍스트를 포함합니다.

| 파일 | bytes | SHA-256 |
| --- | ---: | --- |
| noto_cjk.otf | 16,433,112 | `6bcb2a0703aa137e874fc2dffa85f6c21ba9a67fa329e81b8c801663af7e992a` |
| noto_emoji.ttf | 10,643,852 | `39ee3c587e10e89669b9ff32703261d10d5f9c4dd5ad147b6b5a1c5200591817` |

Wrapper JAR 및 공식 배포본의 무결성을 확인했습니다. 배포 ZIP SHA-256은 Wrapper properties에 고정되어 있습니다: `0d585f69da091fc5b2beced877feab55a3064d43b8a1d46aeb07996b0915e0e0`.

## 파일 역할

| 경로 | 역할 |
| --- | --- |
| `compose-preview/` | 독립 Gradle 설정, Wrapper, 실제 Compose Button, Wasm 진입점, 정적 bridge/HTML/폰트 라이선스 |
| `app/internal/compose-poc/` | 개발 모드 전용 페이지와 옵션/코드 UI |
| `app/components/compose/PreviewFrame.tsx` | iframe 수명주기, 메시지 연결, 상태와 오류 표시 |
| `data/compose/button.ts` | 기본 옵션 |
| `lib/compose/` | 옵션 검증, 프로토콜/세션, Kotlin 코드 생성, 단위 테스트 |
| `scripts/prepare-compose-fonts.mjs` | 공식 폰트 다운로드와 해시 검사 |
| `scripts/sync-compose-preview.mjs` | 배포물 검증·동기화·안전한 제거 |
| `scripts/check-compose-browser.mjs` | 별도 임시 프로필로 Chrome/Edge 실제 통합 검사 |
| `.gitignore`, `eslint.config.mjs`, `tsconfig.json` | 생성 산출물 제외 |

홈페이지, Header, 루트 layout, sitemap, robots, Google verification, 기존 공개 페이지, 계산기, `data/sushi.ts`, package.json/lockfile은 변경하지 않았습니다.

## 통신과 코드 생성

React가 `text`, `enabled`, `theme`의 원본 상태를 소유합니다. 고정 JSON 메시지로만 Kotlin 상태를 변경합니다. 폰트 바이트와 FontFamily resolver 준비 후 프레임을 기다려 READY를 보냅니다. 옵션 변경은 iframe이나 Wasm을 재로딩하지 않습니다.

- 채널 `ilsengga-compose-preview`, protocolVersion `1`, component `button`.
- `HELLO → READY → SET_OPTIONS → APPLIED`; 오류는 `ERROR`.
- 양쪽에서 origin과 source 검사. sessionId/requestId/revision으로 오래된 응답과 중복 적용을 거릅니다.
- JSON 최대 4096 UTF-16 code units, 텍스트 최대 120, enabled는 boolean, theme은 light/dark만 허용합니다.
- HELLO는 1.5초 간격 최대 20회, 적용 응답은 10초 제한입니다. effect 종료 시 리스너/타이머를 정리합니다.
- APPLIED는 상태 수신 확인이며 GPU 렌더링 완료 시각을 보장하지 않습니다.
- Wasm/폰트/초기화 실패 시 안내를 표시하고 코드 생성은 계속 사용할 수 있습니다.

생성 코드는 import와 `@Composable fun GeneratedButton(onClick: () -> Unit)`을 포함합니다. Android 앱의 MaterialTheme 안에서 호출합니다. Activity 전체 코드는 아닙니다. 따옴표, 역슬래시, `$`, 개행, 탭, 제어 문자, Unicode separator, surrogate를 Kotlin 문자열 규칙에 맞게 이스케이프합니다. 미리보기 테마는 생성 코드를 변경하지 않습니다. 복사는 전체 생성 코드를 대상으로 하며 옵션 초기화가 제공됩니다.

## 배포 전 정리

페이지는 development 이외의 모드에서 404이며 부모/iframe HTML 모두 noindex입니다. 다만 `public/` 파일은 Next.js가 직접 서빙하므로, 로컬 동기화 후 그 폴더를 그대로 배포하면 iframe 파일 자체가 노출될 수 있습니다. 배포할 작업 트리에서는 다음을 실행하세요.

```powershell
node scripts/sync-compose-preview.mjs --remove
node scripts/sync-compose-preview.mjs --check-absent
npm run build
```

동기화 스크립트는 소유권 marker와 모든 파일 해시를 검증합니다. 미완성 빌드, 사용자 추가/수정 파일, 외부 경로와 symlink를 발견하면 거부합니다. 검증한 새 디렉터리를 준비한 뒤 교체하고 실패 시 복구합니다. 사용자 파일을 강제 삭제하지 않습니다. 이전 해시 파일은 완전 교체로 남지 않습니다. 생성물과 폰트는 Git에서 제외되므로 새 checkout에는 없습니다. 최종 검증 후 `public/compose-preview`를 제거한 상태로 정리했습니다.

## 재현 가능한 검사

```powershell
node --experimental-strip-types --test lib/*.test.mjs lib/compose/*.test.mjs scripts/sync-compose-preview.test.mjs
npm run lint
node node_modules/typescript/bin/tsc --noEmit --incremental false
npm run build
git diff --check
```

개발 서버와 동기화한 산출물이 있을 때:

```powershell
node scripts/check-compose-browser.mjs
# Edge 등은 현재 프로세스의 COMPOSE_BROWSER에 실행 파일 경로를 지정
# 다른 로컬 포트는 COMPOSE_TEST_URL로 지정
```

브라우저 검사는 클립보드 복사를 검사한 뒤 기존 텍스트를 복구합니다. 결과 JSON과 스크린샷은 Git에서 제외된 `compose-preview/build/browser-check/`에 저장되며 다음 실행에서 덮어씁니다. 프로필은 시스템 임시 디렉터리에 새로 만들고 개인 브라우저 프로필은 사용하지 않습니다.

## 실제 검증 결과 (2026-12-10~12, JST)

- JDK 25.0.3에서 Kotlin/Wasm production distribution 빌드 성공. 최종 재검사도 성공(대부분 UP-TO-DATE). 최초 전체 빌드와 폰트 수정 후 컴파일을 별도로 수행했습니다.
- 기존 계산기 175개 + 신규 35개 = 210개 테스트 통과. 신규: 프로토콜 14, bridge 3, 코드 생성 14, 안전한 sync 4.
- lint, TypeScript, Next.js production build(42개 페이지 생성), diff-check 통과.
- 로컬 production 서버에서 `/internal/compose-poc`와 `/compose-preview/index.html` 모두 404 확인. 홈, apps, 두 체크리스트, food/sushi와 상세 예시, 세 계산기, robots/sitemap은 200이며 sitemap에 PoC나 developer 경로가 없음을 확인했습니다.
- Chrome 159.0.8154.58 / Edge 158.0.4370.61: 실제 Button, 한글/일본어/이모지, text/enabled/theme, reset, 전체 코드 복사, iframe/Wasm 재로딩 없음, JS/Wasm MIME, 정상 경로 오류 없음 확인.
- 1280px 데스크톱과 390px 모바일 viewport에서 확인. 모바일은 에뮬레이션이며 실제 스마트폰 검증이 아닙니다.
- Wasm 요청을 의도적으로 차단했을 때 오류 안내 및 코드 생성 유지 확인. 해당 차단에 의한 오류는 정상 경로 오류 집계에서 분리했습니다.
- Edge 첫 실행은 CDP cache-clear timeout이 발생했으며 재실행은 전체 통과했습니다.
- 생성 코드 3종(다국어/이모지, 문자열 이스케이프/제어 문자, 빈 문자열)을 별도 임시 Android 프로젝트에서 `compileDebugKotlin`로 컴파일 성공. JDK 25, Gradle 9.3, AGP 9.0, Kotlin/Compiler 2.3.21, Material 3 1.4.0, 기존 SDK 37.0/build-tools 36.0.0, minSdk 23, JVM target 17 사용. AGP built-in Kotlin보다 우선하도록 Kotlin Android plugin 2.3.21을 선언했습니다. SDK 자동 다운로드는 비활성화했습니다.
- Android 검증에는 AGP의 tested compileSdk 범위(36.1)보다 높은 기존 SDK 및 SDK XML 버전 경고가 있었습니다. Android 기기/에뮬레이터 실행이나 픽셀 일치까지 검증하지 않았습니다.
- Webpack은 큰 번들에 대한 성능 경고를 냅니다. Node 테스트에는 experimental strip-types / module type 경고가 있습니다. 이를 없애기 위해 기존 Next.js package 설정을 변경하지 않았습니다.

### 크기와 측정값

| 항목 | raw bytes |
| --- | ---: |
| Skiko `bccfa839aa4b38489c76.wasm` | 8,405,319 |
| 앱 `e741f07eacc17262409d.wasm` | 1,644,535 |
| Wasm 합계 | 10,049,854 |
| 두 폰트 합계 | 27,076,964 |
| 전체 배포 파일 11개 (map/라이선스 포함, sync marker 제외) | 39,414,655 |

Windows 로컬 Next dev, headless 브라우저, 네트워크 throttling 없음, 각각 1회 cold/cache 재사용 reload 측정입니다. 배포 서버나 평균/백분위 성능을 의미하지 않습니다.

| 브라우저 | iframe READY cold / warm | iframe first-paint cold / warm |
| --- | --- | --- |
| Chrome | 6088.3 / 2380.9 ms | 2832 / 668 ms |
| Edge | 6262.5 / 2183.7 ms | 2872 / 452 ms |

READY는 iframe performance 시작점부터 폰트 준비와 Compose 프레임 대기 이후까지의 시간입니다. UI에 표시되는 연결 시작 기준 READY 시간과 기준점이 다릅니다. first-paint는 브라우저 Paint Timing이며 Button 픽셀의 첫 표시를 특정하는 지표가 아닙니다. 스크린샷에서 준비 완료 후 실제 렌더링을 별도로 확인했습니다.

두 브라우저 모두 iframe 리소스 6개의 cold transferSize 합은 27,492,797 bytes, warm은 1,800 bytes였습니다. HTML 및 부모 Next 리소스는 제외되며 warm 값은 캐시 재검증 비용을 포함합니다. raw 배포 크기와 압축 전송량을 혼동하지 마세요.

## 범위와 다음 단계

Button 하나의 PoC만 구현했습니다. 정식 개발 도구 카테고리와 `/developer`, sitemap 등록, 다른 컴포넌트, 아이콘 선택, 광고, Kotlin/JS fallback은 이번 범위에서 제외했습니다. Firefox/Safari와 실제 모바일, Android 실행, production 네트워크 성능은 미검증입니다. Web과 Android는 폰트/플랫폼 차이로 픽셀이 같지 않을 수 있습니다.

정식 MVP 전에는 폰트 서브셋과 캐싱으로 초기 용량을 줄이고, 지원 브라우저/실기기와 접근성을 검증하며, 공개 경로/배포 파이프라인을 설계하는 것이 우선입니다. 그 다음 Button variant, 색상/크기/아이콘을 옵션 스키마와 코드 생성기에 함께 확장할 수 있습니다.
