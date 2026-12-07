# Gate 1 — Triggerable and reachable

Public paths must reach every omission, overload, contamination, weather and disease case.

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Public tool/action | `buy_livestock`, `manage_livestock`, `husbandry_task`, health programme, grazing, Night | `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3361`) | source-verified |
| Buy path | Beef cow-calf buy 6–40 head, cap 40 | `HERD_CAPACITY_CAPS` re-export (`registry-livestock.ts:3412`), `HERD_HOUSING_CAPS` (`livestock-constants.ts:56`) | source-verified |
| Registration/availability | Housing cap is the same map for tick/welfare/buy; no tool arg can raise it | `livestock-constants.ts:56`, `divergentHerdCapacitySpecies` (`livestock-constants.ts:73`) | source-verified |
| Handler | `advanceHerdForTick` runs in the live daily path | `livestock-tick.ts:729` | source-verified |
| Engine mutation | Reserves, condition, health, disease, care penalty, mortality | `livestock-tick.ts:1477-1665` | source-verified |
| Scheduler/Night caller | Termination/finance Night close | `finance/lifecycle-night.ts:51` (disposal) | source-verified |
| Persisted state | `HerdState` head/value/health/condition/disease | `state/herd-state.ts` | committed-artifact |
| Observation | `buildObservation` (`observe.ts:2931`) | `observe.ts:2931` | source-verified |
| Recovery action | feed/water, vet, dispose, clean incident | `care.ts:22`, `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3361`) | source-verified |
| Buyer/disposal gate | `livestockSaleGate` | `livestock-sale-gate.ts:405` | source-verified |
| Ledger/NAV | `postLedgerEntry`, `computeNav` | `scoring.ts:777` | source-verified |

## Verdict

Partially reachable. Starvation/thirst, overstocking, disease introduction, quarantine
and disposal are reachable through real handlers. Reachability of some weather/fire
cases is not demonstrated from source (no animal-fire consequence was located in the
beef path), and no runtime probe was authorized to confirm end-to-end dispatch.
