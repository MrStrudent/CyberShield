# CyberShield Dashboard

A professional cybersecurity threat intelligence platform for monitoring email breaches, scanning URLs for malware/phishing, performing IP reputation lookups, and viewing a live threat dashboard.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/cybershield run dev` — run the frontend (port 19380)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (auto-provisioned)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + Recharts + wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract source of truth
- `lib/db/src/schema/queryHistory.ts` — DB schema for query history
- `artifacts/api-server/src/routes/` — all API route handlers
- `artifacts/api-server/src/services/` — external API integrations
  - `virustotalService.ts` — VirusTotal URL + IP analysis
  - `breachService.ts` — Have I Been Pwned email breach checks
  - `ipService.ts` — IPInfo geolocation + AbuseIPDB reputation
- `artifacts/cybershield/src/pages/` — all frontend pages

## Architecture decisions

- All external API calls are backend-only — API keys never reach the frontend
- Mock responses are returned automatically when API keys are not configured, so the app works in demo mode out of the box
- Query history is stored in PostgreSQL and drives all dashboard stats
- OpenAPI-first: frontend uses generated React Query hooks from `@workspace/api-client-react`

## Product

- **Dashboard**: Stats overview (total scans, breaches, malicious URLs, abusive IPs), live threat feed, threat distribution chart
- **Email Breach Checker**: Check any email against Have I Been Pwned — shows breach list with dates and compromised data types
- **URL Analyzer**: Submit a URL to VirusTotal — shows risk level (safe/suspicious/dangerous), detection count, and which antivirus engines flagged it
- **IP Lookup**: Check any IP via IPInfo + AbuseIPDB — shows geolocation, ISP, ASN, and abuse confidence score
- **Query History**: Full table of all past lookups with risk badges and delete actions

## User preferences

- Dark mode only — no light mode toggle needed
- Cyberpunk/tactical aesthetic with electric cyan accents

## Gotchas

- Run `pnpm run typecheck:libs` after any DB schema changes so `@workspace/db` exports are updated before typechecking routes
- After OpenAPI spec changes, always run codegen before editing routes or frontend
- Mock responses activate automatically when env vars are missing — no errors in demo mode

## API Keys (optional — demo mode works without them)

Set these in the Secrets tab to enable real data:
- `VIRUSTOTAL_API_KEY` — VirusTotal API v3 key
- `HIBP_API_KEY` — Have I Been Pwned API key
- `ABUSEIPDB_API_KEY` — AbuseIPDB API key
- `IPINFO_TOKEN` — IPInfo.io token

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
