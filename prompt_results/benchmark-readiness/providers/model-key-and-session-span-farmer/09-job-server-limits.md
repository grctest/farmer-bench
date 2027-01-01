# Stage 9 — Job/server limits

## Documented contract

`lat.md/operator-dashboard.md#Jobs and live events` says the job-request schemas and the cockpit form share bounds from `src/farmbench/providers/job-limits.ts`, including `SESSION_SPAN_DAYS`, so browser and server agree.

## What works

- `src/_elysia/app/src/protocol.ts#SessionSpanSchema` is built from `SESSION_SPAN_DAYS` and used by `JobRequestSchema` for both `kind: 'run'` and `kind: 'season'`.
- `src/farmbench/providers/job-limits.ts` is imported by the Astro cockpit (`AIScreen.tsx`, `session-span-field.tsx`), so the form and server share the vocabulary.
- `src/_elysia/app/src/jobs/kinds.ts#buildJobCommand` emits `--session-span` only from the validated request field (`request.sessionSpanDays`) for both `run` (when `driver === 'ai'`) and `season`.
- `tests/unit/cli-season-models.test.ts` rejects unpublished session spans.
- Probe: `buildJobCommand({kind:'season', provider:'mock', models:['m'], seasonId:'s1'})` → argv includes `--provider mock --model m --data-dir /tmp/dd` (span omitted when unset).

## Broken or missing

- No defect found: the server, protocol and browser all derive from the same `SESSION_SPAN_DAYS`.

## Fix

- None required.
