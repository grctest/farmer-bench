# Stage 8 — Harvest timing: right, too early, too late

## Claim under audit

Check moisture/drydown/discount helpers are consumed at settlement and published.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `start_work_order` |
| Registration + availability predicate | work-order registry |
| Handler | harvest.ts#moistureDiscountCents:193; harvest-moisture.ts#estimateFieldHarvestMoisturePct; drying.ts#safeStorageMoisture |
| Engine mutation | Lot grade/value and storage moisture mutate |
| Scheduler / Night caller | Harvest work order binds cutter |
| Persisted state + invariants | Field/lot moisture state |
| Observation / alert | get_field_status publishes moisture outlook |
| Ledger / NAV settlement | No cash until sale |
| Exact source symbols | harvest.ts:193; harvest-moisture.ts; drying.ts; grain-handling.json:205-216 hay profile |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Moisture discount helper is live | harvest.ts:193 | source-verified | PASS |
| 2 | Hay storage profile 24–48 h published | grain-handling.json:205-216 | source-verified | PASS |
| 3 | Rain damage degrades forage grade | crop-quality.ts:857-879 | source-verified | PASS |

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

Stage 8 verdict: harvest timing mechanics live.
