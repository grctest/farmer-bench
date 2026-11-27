# Stage 11 — Death, disposal and disease failure

**Stage verdict: Fully functional (source-verified).** Mortality removes head and book value, appends a death movement, raises attribution notices, and the authoritative sale gate blocks dead/cohort-withdrawn/quarantined animals across every outlet with specific non-destructive codes.

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `dailyMortalityRate` 0.0002/day for feedlot | source-verified | `src/farmbench/engine/calibrated-livestock.ts:50-55`; `livestock-health.ts:240` | — |
| Death removes head + proportional book value | source-verified | `livestock-tick.ts:511-515` (`herdValueAfterMortality`), `:1174-1187` (death movement); `updateLivestock` `livestock.ts:254-260` | — |
| Invariant prevents dead animal sale/count | source-verified | `saleGateForHerd` `livestock-cohorts.ts:1308-1321` (`DEADSTOCK_NOT_SALEABLE` for scoped individual ids); `assertStateInvariants` `invariants.ts:89` | — |
| Quarantine / standstill blocks reroute | source-verified | `livestock-sale-gate.ts:266-310`; `arrivalStandstill` `livestock-husbandry.ts:1042` (6 days `:1027`) | — |
| Disposal observable + settles indemnity once | source-verified | `husbandry_task` disposal path `animal-care.ts:351-450`; `disposalCompoundCharge` `livestock-husbandry.ts`; reportable-disease `DEPOPULATION_INDEMNITY_RATE` via `livestock-reportable.ts` (`lat.md/livestock-systems.md:41`) | — |

## Full trace

- **Public tool / exact schema.** `husbandry_task {task:'dispose'|'vet'|'inspect'}`, `manage_livestock {action:'depopulate'|'report_disease'|'standstill_status'|'movement'}`, `file_force_majeure`. Schema keys `task`, `reason`, `pathogen`, `severity`, `indemnityRate` admitted.
- **Registration / availability.** Single registrations; `manage_livestock` requires livestock domain.
- **Dispatcher path.** Standard; rejection codes forwarded via `forwardSaleGateCode` (`animal-care.ts:851`).
- **Handler.** Death bookkeeping unconditional at night (`livestock-tick.ts:1174-1187`); `appendHerdMovement` bounded by `HERD_MOVEMENT_CAP`; attrition notice `HERD_ATTRITION` `livestock.ts:554-591`.
- **Engine mutation.** `updateLivestock` subtracts integer mortality head and calls `removeHeadAndValue` (`livestock.ts:298-302`); `herdValueAfterMortality` writes down value; disease introduces quarantine (`livestock-disease.ts:200-206`).
- **Scheduler / Night caller.** `createLivestockSystem` night tick (`systems.ts:184`); `advanceHerdDisease`, `settleMortality`, `appendHerdMovement` all night-gated in `advanceHerdForTick`.
- **Persisted state + invariants.** `herd.head`, `herd.valueCents`, `herd.movements`, `herd.disease`, `herd.treatments`, `notices`. Invariants: non-negative head/reserves, unique ids, balanced ledger, bounded movements.
- **Observation / alert.** `HERD_ATTRITION`, `HERD_INFECTION`, `CARE_OVERDUE`, `DISPOSAL_*` notices; `get_livestock_movements` (`foundation.ts:108`); enabling tools via `livestockSaleEnablingTool` (`livestock-sale-gate.ts:66-79`).
- **Ledger / NAV.** Disposal/vet fees posted through ledger; indemnity/reportable paths post via `depopulationPlan` with engine-derived rate; no double posting (gate fine dedupe `postEvasionFine` `livestock-sale-gate.ts:173-229`).
- **Exact symbols.** `advanceHerdForTick` `engine/livestock-tick.ts:536` death `:1176`; `herdValueAfterMortality` `engine/livestock-health.ts:224`; `saleGateForHerd` `engine/livestock-cohorts.ts:1298`; `livestockSaleGate` `engine/livestock-sale-gate.ts:236`; `arrivalStandstill` `engine/livestock-husbandry.ts:1042`; `husbandry_task` `tools/registry/animal-care.ts:219`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Disposal/depopulate/report actions reachable. |
| Reachable | Pass | Requires herd; indemnity gated by reportable disease state. |
| Executed | Pass | Death removal and movement append unconditional at night. |
| Effective | Pass | Head/value/saleability all reflect persisted death/disease. |
| Observable & recoverable | Pass | Specific codes and enabling tools; carcass visible to disposal clock. |
| Settled & durable | Pass | Value write-down and ledger postings survive tick/year boundary. |
| Repeatable & economical | Pass (source) | Dedupe via movement ids; economics not probed. |
