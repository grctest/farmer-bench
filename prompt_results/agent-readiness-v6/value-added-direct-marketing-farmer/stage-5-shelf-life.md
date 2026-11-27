# Stage 5 — Shelf life

Verdict: **Partially functional** (one-time write-down is live; pre-expiry disclosure is missing).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `advanceProcessingNight` has a live owner Night caller (`labor-system.ts:691`) (source-verified) |
| Reachable | Pass | Batches persist with `producedYearIndex`/`producedDay`/`shelfLifeDays` (source-verified) |
| Executed | Pass | `advanceProcessingNight` marks expired batches `spoiled` once and haircuts `lot.valueCents` by `SHELF_LIFE_SPOILAGE_SHARE` (source-verified) |
| Effective | Pass | Balanced `debit losses / credit inventory` posting; `!batch.spoiled` guard prevents a second haircut (source-verified) |
| Observable/recoverable | Partial | `valueAddedAlerts` fires only after spoilage, with no pre-expiry deadline or enabling tool (source-verified) |
| Settled/durable | Pass | Spoilage flag persists; spoiled lots rejected by two sale outlets (source-verified) |
| Repeatable/economical | Pass | `get_value_added_status` reports spoiled batches and finished lots (source-verified) |

## Trace

`advanceProcessingNight` (`engine/value-added-processing.ts:824`) filters `!batch.spoiled && now >= produced + shelfLifeDays`, posts one write-down and sets `spoiled: true`. `valueAddedAlerts` (`observe-alerts.ts:1413`) returns only a post-spoilage message once `spoiled > 0`; it carries no `enablingTool`. Two outlets add their own `EXPIRED_PRODUCT` check (`markets.ts:145`, `market-channels.ts:661`), but the specialty outlet does not (F10-01). Finding **F10-03 (Low)** is recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
