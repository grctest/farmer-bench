# Stage 4 — Weather, Celsius GDD and the flowering gate

## Claim under audit

Confirm Celsius scaling, predicted flowering day and that flowering gates the cut.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_forecast` / `get_field_status` |
| Registration + availability predicate | info registry, phase * |
| Handler | phenology.ts#gddForDay / #stageForGdd / #predictedFloweringDayFor; timing-curves.ts:146-151 |
| Engine mutation | Stand stage/gddAccrued mutate |
| Scheduler / Night caller | Night tick advances stand |
| Persisted state + invariants | Stand state; cut windows from catalog |
| Observation / alert | get_field_status publishes predicted flowering |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | cut_flowers.json:6-21; timing-curves.ts:146-151; phenology.ts:292-320; crop-completion.ts:1272-1282 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Celsius per-cut basis | cut_flowers.json:16-21 | source-verified | PASS |
| 2 | flowering unlocks a cut | crop-completion.ts:1272-1282 + flowerStandHarvestReady | source-verified | PASS |
| 3 | Flowering heat/rain damage helpers live | timing-curves.ts#floweringHeatYieldFactor:656; harvest overlay | source-verified | PASS |
| 4 | Four cut windows fit the 365-day horizon | cut_flowers.json:6-15 (last ends day 263) | source-verified | PASS — source-derived arithmetic |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 4 verdict: flowering gate and calendar are live; no runtime probe.
