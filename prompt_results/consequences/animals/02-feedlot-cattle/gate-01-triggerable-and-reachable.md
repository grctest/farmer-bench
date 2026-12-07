# Gate 1 — Triggerable and reachable

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Public tool/action | `buy_livestock`, `manage_livestock`, `husbandry_task`, health programme, processor queue, Night | `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3361`) | source-verified |
| Buy path | `feedlot` 0–60 head, cap 60 | `HERD_HOUSING_CAPS` (`livestock-constants.ts:56`) | source-verified |
| Availability predicate | Same cap for tick, welfare and buy; no arg can raise it | `livestock-constants.ts:56`, `divergentHerdCapacitySpecies` (`:73`) | source-verified |
| Handler | Live daily tick | `advanceHerdForTick` (`livestock-tick.ts:729`) | source-verified |
| Engine mutation | Ration/reserve, pen condition, disease, mortality | `livestock-tick.ts:1477-1665` | source-verified |
| Scheduler/Night | Finance Night close | `finance/lifecycle-night.ts:51` | source-verified |
| Observation | `buildObservation` | `observe.ts:2931` | source-verified |
| Recovery | feed/water, manure removal, treat, thin | `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3361`) | source-verified |
| Buyer/disposal gate | `livestockSaleGate`, `processorDeliveryAcceptance` | `livestock-sale-gate.ts:405`, `livestock-processing.ts:964` | source-verified |
| Ledger/NAV | `postLedgerEntry`, `computeNav` | `scoring.ts:777` | source-verified |

## Verdict

Partially reachable. Ration failure, water outage, overdensity, manure buildup, disease
and processor refusal have real handlers. Fire/spill animal consequences and end-to-end
dispatch were not runtime-confirmed.
