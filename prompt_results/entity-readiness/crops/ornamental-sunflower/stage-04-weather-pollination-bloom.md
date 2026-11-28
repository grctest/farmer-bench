# Stage 4 — Weather, pollination and the bloom gate

## Claim under audit

Confirm bloom-stage cut gate, pollination response and no oilseed grain-fill path.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_forecast` / `get_field_status` |
| Registration + availability predicate | info registry, phase * |
| Handler | phenology.ts#flowerStandHarvestReady:313; bees.ts:525-530; agronomy.ts:899-909 |
| Engine mutation | Stand stage/quality mutate at bloom |
| Scheduler / Night caller | Night tick + harvest work order |
| Persisted state + invariants | Stand + pollination state |
| Observation / alert | get_field_status publishes bloom/pollination outlook |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | sunflower_flowers.json:15-21,50; bees.ts:525-530; agronomy.ts:899-909; timing-curves.ts:152-157 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Celsius per-cut basis | sunflower_flowers.json:15-21 | source-verified | PASS |
| 2 | Pollination boosts quality at flowering | bees.ts:529-530; agronomy.ts:899-909 | source-verified | PASS |
| 3 | Oilseed floweringHeatYieldFactor not reused for stems | yield.ts:226-273 flower branch | source-verified | PASS |
| 4 | Bloom stage gates the cut | crop-completion.ts:1272-1282 | source-verified | PASS |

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

Stage 4 verdict: bloom and pollination gates are live.
