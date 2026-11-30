# Gate 02 — Immediate and stateful (oats)

Gate statement: The first material effect of each oats omission changes persisted stand, field, work-order, or grain/straw lot state on the 32 lb/bu basis.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Plant into frozen seedbed debits seed immediately | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` |
| Registration | Planting work-order tool registered | `src/farmbench/tools/registry-work-order-planting.ts` |
| Availability predicate | Soil-temperature gate blocks or flags cold planting | `src/farmbench/engine/timing-curves.ts#soilTemperatureGate` |
| Handler | Frost stand-fail check persists stand loss | `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Engine mutation | Frost kill factor mutates stand | `src/farmbench/engine/timing-curves.ts#frostKillFactor` |
| Scheduler/Night caller | Crusting loss accrues from rain after planting | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction` |
| Persisted state | Stand stage/GDD, infectionPressure, lot bushels persisted | `cropStand`, grain lot `cropId = oats` |
| Observation/alert | First alert names frozen seedbed/frost cause | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Replant re-debits 2.5 bu/ac seed | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Ledger/settlement | Seed bushels post to ledger at plant | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass — first effects are persisted, not advisory.
Evidence class: source-verified.
