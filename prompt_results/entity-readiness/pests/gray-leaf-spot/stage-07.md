# Stage 7 — Resistance across seasons

**Result: fully functional.** Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | `application-constraints.ts#resistanceFactorAfterSpray` (1785-1806), constants `RESISTANCE_SAME_MODE_TRIP=2` (1774), `RESISTANCE_UNDERDOSE_INCREMENT=0.15` (1777), tank-mix `+0.05` (1804); `agronomy.ts#fieldMoaResistance` (623-732). | source-verified | yes |
| Reachable | Completed same-mode spray work orders on the field are the only prerequisite; no extra enabling tool. | source-verified | yes |
| Executed | `fieldMoaResistance` rebuilds from completed spray orders in completion order, applies stored dose and tank-mix flags, resets streak at year boundaries (`agronomy.ts:628-731`); spatial path at `spatial-nutrients-spray-health.ts:860-864`. | source-verified | yes |
| Effective | `fieldPestQuality` receives `Math.min(0.5, fieldMoaResistance(...))` (`agronomy.ts:1713`) and drags the post-spray quality reset toward the untreated floor (`:1078-1082`); `sprayResistanceDecision` blocks at 0.9 (`field-work-resistance.ts:25,31-34`). | source-verified | yes |
| Observable/recoverable | `observe-alerts.ts:2555,4010` publishes persisted same-mode resistance beside the last spray; `priorYearResistanceAdvisory` reports missing historical label metadata. | source-verified | yes |
| Settled/durable | Resistance is recomputed from persisted work orders on every read, so it survives tick/phase/year boundary; invariant `assertFieldChemicalState` bounds it (`invariants.ts:714-717`). | source-verified | yes |
| Repeatable/economical | Rotation resets the streak; mechanical weed passes relieve 0.1 per pass (`MECHANICAL_RESISTANCE_RELIEF_PER_PASS`, `agronomy.ts:496`); deterministic. | source-verified | yes |

## Complete trace

- **Public tool / action / schema:** resistance is not a mutation tool; it is a
  derived field in `get_field_status` / `get_observation` reads and a gate in
  `spray_field`. `priorYearResistanceAdvisory` and `projectResistanceTrajectory`
  are advisory reads only.
- **Registration / availability predicate:** read paths are phase `'*'`; the
  gate lives in `field-work-resistance.ts#sprayResistanceDecision`, called by
  `sprayThresholdBlock` (`field-work.ts:418`).
- **Handler / engine mutation:** `sprayResistanceFlags` (`agronomy.ts:503-529`)
  derives `underDosed` from the engine label via `subLabelRateOutcome` and
  `tankMixConflict` from `firstTankMixConflict` — both state-derived, not caller
  attestations. `withRecordedSprayMode` stamps `modeOfAction` on the completed
  order's effect (`field-work-resistance.ts:37-70`).
- **Scheduler / Night caller:** `fieldMoaResistance` is recomputed from
  `state.workOrders` on the agronomy tick and on reads; the zonal spray-health
  settlement writes `zone.resistanceByMoa`
  (`spatial-nutrients-spray-health.ts:860-879`).
- **Persisted state / invariants:** `workOrder.effectData.modeOfAction`,
  `rateLPerAcre`, `tankMixIds`, `lastProgressTick`;
  `field.cropQuality.settledPestProfileId`; `zone.resistanceByMoa`.
- **Observation / alert:** `observe-alerts.ts#fieldDecisionProjection` publishes
  persisted resistance and `pestProfileDisclosure` labels provisional profiles;
  the spray refusal at ≥0.9 names `scout_field`.
- **Ledger / NAV settlement:** resistance lowers post-spray efficacy and thus
  realized lot value through `fieldPestQuality → cumulativeQuality → harvest`;
  no standalone cash posting.
- **Exact source symbols:** `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`,
  `src/farmbench/engine/agronomy.ts#fieldMoaResistance`,
  `src/farmbench/engine/spatial-nutrients-spray-health.ts` spray-health pass.
- **Evidence class:** source-verified.

## Advisory separation

`pests.ts#projectResistanceTrajectory` is the hypothetical multi-season
calculator with **no production caller** (`grep` over `src/`); it does not
produce settled resistance. `agronomy.ts#fieldMoaResistance` is the live path,
exactly as the post-remediation note states. Repeated same-mode fungicide passes
on corn/corn_early persist a real penalty through completed work orders; there
is no GLS-specific exception.
