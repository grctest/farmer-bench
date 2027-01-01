# Stage 4 — Session-span vocabulary

## Documented contract

`lat.md/providers.md#Session loop` says the session span is one simulated day by default, or 7/30/90/365 days chosen from `SESSION_SPAN_DAYS`.

## What works

- `src/farmbench/providers/job-limits.ts#SESSION_SPAN_DAYS` = `[1, 7, 30, 90, 365] as const`; `SessionSpanDays` type derived.
- `src/_elysia/app/src/protocol.ts#SessionSpanSchema` (built from `SESSION_SPAN_DAYS`) enforces the same closed union on `JobRequestSchema` (run and season variants) and the browser imports `job-limits.ts` for the same list.
- `src/farmbench/providers/job-limits.ts` is imported by `src/_astro/src/islands/AIScreen.tsx` and `src/_astro/src/components/ai/session-span-field.tsx`, so the form and server agree.
- `tests/unit/cli-season-models.test.ts` includes `rejects unpublished session spans`.
- Probe: `SESSION_SPAN_DAYS` printed `[1,7,30,90,365]`.

## Broken or missing

- No defect found.

## Fix

- None required.
