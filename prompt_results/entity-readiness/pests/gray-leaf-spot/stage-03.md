# Stage 3 — The advisory-only trap

**Result: fully functional.** Evidence class: **source-verified** (caller map),
**historical** only where prior-report wording is quoted.

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | All five named helpers are exported from `pests.ts`; advisory advertisement is via `scout_field`/`observe` views, not a mutation tool. | source-verified | yes |
| Reachable | Advisory callers are reachable read paths (`scout_field`, `get_field_status`/explain views, `pestObservationAlerts`). | source-verified | yes |
| Executed | Caller map below (search across `src/`). | source-verified | yes |
| Effective | `pestLossBand` settles through `pestSettlementEconomics`; `pestTreatmentDecision` drives the live alert; `pestDailyGrowth`/`projectResistanceTrajectory` have **no** production callers. | source-verified | yes |
| Observable/recoverable | Advisory outputs carry `advisoryOnly:true` / `ADVISORY_PROJECTION_BASIS`; the alert names a registered enabling tool. | source-verified | yes |
| Settled/durable | Advisory outputs post no ledger/state; settlement path persists on the lot. | source-verified | yes |
| Repeatable/economical | Pure helpers; no state, no hidden RNG. | source-verified | yes |

## Caller map (source-verified; `grep` over `src/**/*.ts`)

| Helper | Production callers (`src/`) | Verdict |
|---|---|---|
| `pestLossBand` | `pests.ts#pestSettlementEconomics` (831) → `crop-completion-harvest.ts:1392` (lot `pestEconomics`); `pests.ts#pestTreatmentDecision` (1105); `observe-views.ts:3299` (advisory yield-limiter block, `advisoryOnly:true` at 3308). | **live settlement + advisory** |
| `pestTreatmentDecision` | `pests.ts#pestObservationAlerts` (785) → `observe-views.ts:5077`; `field-work-advisory.ts:176` (`pestEpidemiologyAdvice`, `advisoryOnly:true`); `info-economy.ts:744` (scouting record). | **live alert driver + advisory** |
| `pestDegreeDayPressure` | `field-work-advisory.ts:232` (forecast, advisory), `observe-alerts.ts:2188` (next-day forecast alert), `observe-views.ts:3295` (advisory explain band). No settlement caller: settlement uses `diseaseInfectionPressure` via `crop-zones.ts#cropWeatherStress`. | **advisory-only** |
| `pestDailyGrowth` | definition only at `pests.ts:1164`; no `src/` caller. | **advisory-only (dead helper)** |
| `projectResistanceTrajectory` | definition only at `pests.ts:1294`; no `src/` caller. Its inner `resistanceFactorAfterSpray` is shared with live paths, but the trajectory itself is unwired. | **advisory-only (dead helper)** |

`economicThresholdPressure` (`pests.ts:1124`) is live: it is called by
`pestTreatmentDecision` (`:1098`) and by `wildlife.ts#economicThresholdForSpecies`
(`:328`) as the vertebrate pressure floor. `pestCropValueCentsPerAcre` (`:701`)
is used by scouting advice (`:144`), the alert helper (`:784`), the scouting
record (`info-economy.ts:743`) and harvest settlement
(`crop-completion-harvest.ts:1396`).

## Complete trace

- **Public tool / action / schema:** `scout_field` (advisory `pestEpidemiologyAdvice`
  block) and the read-only explain/alert slices of `get_field_status` /
  `get_observation`; no mutation tool exposes an advisory helper as settlement.
- **Registration / availability predicate:** advisory data is produced by read
  entries (`observe`/`field_work` domains); none is a mutation tool, so no
  capacity/cash/certification gate applies.
- **Handler / engine mutation:** advisory handlers mutate nothing; the only
  state-writing advisory-adjacent call is the **paid scouting visit**
  (`info-economy.ts:759-777`), which is honestly priced.
- **Scheduler / Night caller:** none for advisory helpers.
- **Persisted state / invariants:** advisory values carry `settlementInput:false`
  and an `ObservationBasis` label (`tools.md#Observations`); they are excluded
  from `settlementBasis.persistedIds`.
- **Observation / alert:** `pestEpidemiologyAdvice` returns `advisoryOnly:true`
  (`field-work-advisory.ts:267`); `observe-views.ts:3304-3310` marks the
  degree-day band `advisoryOnly:true`; `pestForecastAlerts`
  (`observe-alerts.ts:2204-2209`) advertises `scout_field`.
- **Ledger / NAV settlement:** only `pestSettlementEconomics` reaches the lot
  (`crop-completion-harvest.ts:1389-1398`, persisted at `:1580`).
- **Exact source symbol:** `src/farmbench/engine/pests.ts#pestLossBand` /
  `#pestTreatmentDecision` / `#pestDailyGrowth` / `#projectResistanceTrajectory`;
  `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`.
- **Evidence class:** source-verified.

## Findings

GLS-03 (Low): the 480-DD advisory band for gray leaf spot is not published by
`observe-views.ts#harvestExplainView`, whose loop is limited to
`['corn_rootworm','fusarium_head_blight']` (`:3289`); GLS degree-day share is
still available via `scout_field → pestEpidemiologyAdvice` (`advisoryOnly:true`).
GLS-04 (Low): caller-supplied cost/efficacy overrides exist on
`pestTreatmentDecision`/`pestLossBand` but no current production caller passes
them. See [findings-and-fixes.md](findings-and-fixes.md).
