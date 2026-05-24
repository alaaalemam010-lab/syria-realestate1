# عقاري — إدارة الصفقات العقارية في سوريا

تطبيق موبايل احترافي لإدارة صفقات العقارات في سوريا بالذكاء الاصطناعي.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/syria-realestate run dev` — run the Expo app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo + React Native (expo-router)
- API: Express 5
- AI: OpenAI via Replit AI Integrations (gpt-5.4)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/syria-realestate/` — Expo mobile app
  - `app/(tabs)/index.tsx` — AI Assistant screen (chat + images)
  - `app/(tabs)/estimate.tsx` — Price estimation screen
  - `app/(tabs)/contracts.tsx` — Legal contract generator
  - `constants/colors.ts` — Dark navy/gold theme tokens
- `artifacts/api-server/src/routes/ai/` — AI backend routes
  - `POST /api/ai/chat` — streaming AI chat with image support
  - `POST /api/ai/estimate` — property price estimation (JSON)
  - `POST /api/ai/contract` — legal contract generation (JSON)

## Architecture decisions

- AI calls are proxied through the Express backend (not direct from app) to keep API keys secure
- Chat uses SSE streaming for real-time response display
- If AI env vars are not set (phone verification pending), server returns friendly Arabic error instead of crashing
- Image picker sends base64 to backend which passes to OpenAI vision
- AsyncStorage handles local state; no database needed for this app

## Product

- المساعد الذكي: محادثة ذكية مع دعم الصور لتحليل العقارات
- تخمين الأسعار: تقدير دقيق لأسعار العقارات السورية بالذكاء الاصطناعي
- العقود القانونية: صياغة عقود بيع وإيجار وفق القانون السوري

## User preferences

- التطبيق باللغة العربية بالكامل مع اتجاه RTL
- ثيم داكن (dark navy + gold) احترافي

## Gotchas

- AI requires phone verification in Replit to activate AI_INTEGRATIONS_OPENAI_BASE_URL
- Body limit is set to 50MB to handle base64 image uploads
- `@workspace/integrations-openai-ai-server` throws at startup if env vars missing — use openai directly with lazy init

## Pointers

- See the `pnpm-workspace` skill for workspace structure
- See the `expo` skill for mobile app patterns
