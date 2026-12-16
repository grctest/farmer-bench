# Stage 1 — Orientation

Question: do `buildObservation` and the info reads surface dated records, expiry dates and enabling refresh tools?

## What works

- `src/farmbench/engine/observe-views.ts` folds `imageryAlerts(state)` into the observation alert list (line ~5041); each `ImageryAlert` carries `id`, `severity`, `enablingTool: 'order_imagery'` and `daysToExpiry` (`src/farmbench/engine/imagery.ts` lines 344–390, source-verified).
- `src/farmbench/engine/observe-alerts.ts` (lines ~3055–3080) projects `adviceAlerts` into observation alerts with `enablingTool: 'get_advice'`, `deadlineDay`, `daysToExpiry`, source and topic, and adds a separate medium alert for the oldest expired read.
- `get_advice` publishes `alerts: adviceAlerts(...)` and `expiresAt` on every read (lines ~407 and ~765), and `get_imagery_status` publishes `expiresAt`, `daysToExpiry`, `fresh`, `advice`, `stale`, `expiringSoon`, `alerts` and `enablingTool` (`src/farmbench/tools/registry/imagery.ts` lines 77–105).

## What is broken or missing

- Observation advice alerts are capped at eight (`observe-alerts.ts` `.slice(0, 8)`) while up to 16 reads are retained (`MAX_ADVICE_READS`), so half of the pre-expiry warnings can be invisible in the main prompt (F1).

## Evidence

- Source-verified: files and lines above.
