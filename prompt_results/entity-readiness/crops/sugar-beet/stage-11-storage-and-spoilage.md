# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

## Claim under audit

Verify a real clamp clock, degradation of sugar/tare over holding, and spoilage flowing to price.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status`, `sell_*` after holding |
| Registration + availability predicate | info + market registry |
| Handler | crop-quality.ts#rootHoldingWindowStatus:353 / #advanceStoredCropQuality:1005 |
| Engine mutation | Lot grade, quantity, valueCents and storageQuality decay nightly |
| Scheduler / Night caller | Night tick calls advanceStoredCropQuality |
| Persisted state + invariants | holding window 20 days from grain-handling.json:194; lot storageQuality |
| Observation / alert | rootHoldingAlerts names enabling sale tool |
| Ledger / NAV settlement | Spoilage reduces lot valueCents, then sale cash |
| Exact source symbols | crop-quality.ts:342-377,1005+; grain-handling.json:182-201 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Clamp window is catalog-derived 20 days | grain-handling.json:194; crop-quality.ts:349 | source-verified | PASS |
| 2 | exceeded/elapsed/window are published | crop-quality.ts:353-377 | source-verified | PASS — SB-02 wrapper resolved |
| 3 | Missing profile silently grants 14 days | crop-quality.ts:348 | source-verified | GAP — SB-03 |
| 4 | Spoilage flows into settled price | advanceStoredCropQuality valueCents decay → settledLotPriceCents | source-verified | PARTIAL (cap SB-01 limits upside, not downside) |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **SB-01 (High, open)** — Value-factor upside above the graded coop quote cannot reach cash
- **SB-02 (Medium, open (partially resolved))** — Prompt cites private/renamed storability symbols; public wrapper now exists
- **SB-03 (Low, open)** — Silent 14-day clamp fallback when a root profile is missing

## Stage verdict

Stage 11 verdict: clamp clock and alerts are live; silent fallback remains (SB-03).
