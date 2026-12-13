# Gate 10 - Repeatable and economical

A second season must terminate without harness faults; guard paths fail safely;
support cost is separate from viability.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Plant a second season, harvest, store, sell |
| Registration/availability predicate | Field free of a standing crop |
| Handler | `applyPlantCompletion`, `applyHarvestCompletion` |
| Engine mutation | New stand over history; continuous-corn penalty from history |
| Scheduler/Night caller | Agronomy |
| Persisted state | History, soil, seedbank |
| Observation/alert | Rotation/carryover alerts |
| Recovery action | Rotation, cover, tillage |
| Buyer/disposal gate | As gate 8 |
| Ledger/NAV settlement | As gate 9 |
| Exact source symbol | `src/farmbench/engine/yield.ts#consecutiveCornSeasons` (:46-59) |
| Evidence class | source-verified (no runtime) |

## Assessment

**Not verifiable without runtime; source support partial.** A second hybrid season is reachable and shares corn's continuous-corn ceiling, but the unharvested-year blind spot (E-01) and the rotation-quality identity split (CE-N2) distort the second-season economics. The -4% seed premium is a real cost lever (`inputs.ts` :245), so the hybrid's margin depends on the frost-escape benefit actually materialising - which only a seeded comparison could prove.
