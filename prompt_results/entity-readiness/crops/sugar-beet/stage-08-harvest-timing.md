# Stage 8 — Harvest timing: right, too early, too late

## Claim under audit

Check moisture helpers are consumed where a root-grade path applies and sugar/tare are published pre-booking.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `start_work_order` |
| Registration + availability predicate | work-order registry; machine capability |
| Handler | harvest.ts#estimateFieldHarvestMoisturePct / harvest-moisture.ts |
| Engine mutation | Harvest delay days and quality overlay mutate lot grade/value |
| Scheduler / Night caller | Harvest work order binds scoped lifter |
| Persisted state + invariants | Stand and lot state; clock day |
| Observation / alert | get_field_status publishes grade outlook and frost forecast |
| Ledger / NAV settlement | No ledger until sale |
| Exact source symbols | harvest.ts#moistureDiscountCents:193; harvest-moisture.ts; crop-quality.ts#sugarBeetQuality:307 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Root moisture path uses harvestQualityOverlay rather than grain moisture | crop-quality.ts:829-855 (moisturePct not stamped) | source-verified | PASS |
| 2 | Sugar 11–21%, tare 4–20% from catalog bands | SUGAR_BEET_QUALITY_BANDS crop-quality.ts:240-246 | source-verified | PASS |
| 3 | Frost forecast is a work-order gate | scheduler/work-orders.ts:162 | source-verified | PARTIAL — not runtime-probed |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | (n/a) |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 8 verdict: grade publication and root-specific overlay are live.
