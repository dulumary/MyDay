# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

# 캘린더 공휴일 설정

캘린더는 같은 출처의 `GET /api/holidays?year=2025`를 호출합니다. Worker는 [공공데이터포털 한국천문연구원 특일 정보 API](https://www.data.go.kr/data/15012690/openapi.do)의 `getRestDeInfo`에서 해당 연도의 12개월을 조회하고, 휴일 여부가 `Y`인 날짜와 공휴일 명칭을 반환합니다. 성공한 연도별 응답은 Worker에서 6시간, 프론트엔드에서 1시간 동안 캐싱합니다.

## 로컬 개발

1. 공공데이터포털에서 특일 정보 API 활용을 신청하고 일반 인증키(Decoding)를 확인합니다.
2. 프로젝트 루트의 `.dev.vars`에 `KASI_SERVICE_KEY="발급받은 Decoding 인증키"`를 설정합니다. 이 파일은 Git에서 무시되며, Worker가 요청 시 키를 URL 인코딩합니다.
3. 의존성을 설치하고 프론트엔드를 빌드한 뒤 Worker를 실행합니다.

   ```sh
   npm ci
   npm run build
   npx wrangler dev --port 8787
   ```

4. 별도 터미널에서 `npm run dev`를 실행하면 Vite가 공휴일 API 요청을 로컬 Worker에 전달합니다. 빌드된 앱과 API는 Worker의 8787 포트에서도 같은 출처로 제공됩니다.

## Cloudflare Workers 배포

```sh
npm run build
npx wrangler deploy
npx wrangler secret put KASI_SERVICE_KEY
```

마지막 명령의 프롬프트에 Decoding 인증키를 입력합니다. Cloudflare 대시보드의 Worker 설정에서도 `KASI_SERVICE_KEY`를 [Secret으로 등록](https://developers.cloudflare.com/workers/configuration/secrets/)할 수 있습니다. 키가 없거나 제공 기관의 요청이 실패하면 캘린더는 공휴일 표시 없이 할 일과 일기를 계속 표시합니다.
