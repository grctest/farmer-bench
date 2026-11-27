# Stage 10 — Interaction with the crop and enterprise served

Mulching earns its keep by terminating a cover for biomass N and residue, and by
the mulch-before-cultivate yield leg. Both effects are real, but they are split
across two completion handlers and an unpriced parallel path.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| `terminate_cover` work order moves cover state, N and residue | `crop-operations.ts#applyFieldOperationCompletion` (1013-1019), `#applyCoverTermination` (963-998) | source-verified | Effective |
| N credit from biomass via `coverCropNitrogenCredit` (3% N) | `soil.ts#coverCropNitrogenCredit` (892-896) | source-verified | Effective |
| Residue return `+0.6 × biomass`; weed seedbank ×0.85 | `crop-operations.ts:989-995` | source-verified | Effective |
| `mulch` stamps `lastMulchYearIndex/Day` and residue ×0.6 | `crop-operations.ts:1207-1215` | source-verified | Effective |
| Mulch-before-till bonus (+2.5%) priced at settlement for stubble crops | `crop-completion.ts:555-571`; `yield.ts#MULCH_BONUS_LEG` (446-463); `timing-curves.ts#MULCH_BONUS_CROPS` (825) | source-verified | Effective / Settled |
| `terminate_crop` effect handler removes only the stand | `crop-completion.ts:1431-1441` — N/residue already applied by `applyFieldOperationCompletion` earlier, so no double count | source-verified | Settled |
| `terminate_intercrop` banks N and residue with zero cash and no machine | `intercropping.ts#terminateIntercrop` (354-403); tool `registry/intercropping.ts:97` | source-verified | Effective — **MUL-009** |
| Non-cover stand can be terminated silently | `createTerminateWorkOrder` (1412-1447) checks only `cropStand !== undefined`; `applyCoverTermination` returns unchanged for non-cover | source-verified | Recoverable — **MUL-010** |
| Wrong field refused | `createOperationWorkOrder` `UNKNOWN_FIELD`/`NO_CROP` (193-195, 1412-1420) | source-verified | Recoverable |

## Full trace

- **Public tool/action + exact schema.** `terminate_crop` (`domain: field_work`,
  phase `M/A/E`) creates `terminate_cover` with
  `effectData:{kind:'terminate_crop'}`; `start_work_order operation=mulch`;
  `terminate_intercrop` (`domain: intercropping`, action `terminate`) operates on
  an `intercrop` seam. Schemas admit `fieldId`, `machineId`, `operator`.
- **Registration / availability predicate.** `terminate_crop` is order 15.2 in
  `field-work.ts:334-344`; `terminate_intercrop` is in
  `registry/intercropping.ts`; all in `TOOL_REGISTRY` once, phase `M/A/E`.
- **Handler.** `createTerminateWorkOrder` requires a standing crop and
  `maybeActivateCropWorkOrder` either binds a machine/operator or leaves an
  actionable proposal (`registry-work-orders.ts#maybeActivateCropWorkOrder`,
  1452-...). `terminateIntercrop` requires an intercrop seam at least
  `INTERCROP_MIN_TERMINATION_AGE_DAYS` (30) old.
- **Engine mutation.** `applyCoverTermination` removes `cropStand`, applies N
  through `applyNutrients` (invariant-preserving flux), adds residue and cuts
  weed seedbank (`crop-operations.ts:983-996`). `applyFieldOperationCompletion`
  for `mulch` reduces residue and stamps the date (1207-1215). At harvest,
  `crop-completion.ts:555-571` reads the mulch stamp and credits `MULCH_BONUS_LEG`
  through `yield.ts#harvestedYield`.
- **Scheduler / Night caller.** `runScheduler` invokes both completion hooks for
  every completed order (`scheduler/index.ts:1623-1691`), skipping the
  whole-field hook for zoned commits to avoid double counting.
- **Persisted state + invariants.** `FieldState.cropStand`, `residueKgHa`,
  `forageKgHa`, `intercrop`, `lastMulchYearIndex`, soil N pools; nutrient mass
  balance is checked by `assertStateInvariants` (`invariants.ts` soil pass).
- **Observation / alert.** Field observation exposes `soilNitrateKgHa`,
  `residueKgHa`, `forageKgHa`, `intercropCompanion` (`observe-views.ts:1300-1324`);
  there is no explicit before/after diff for the N/residue the agent paid for.
  `intercropAlerts` surfaces unterminated companions (`intercropping.ts:428-...`).
- **Ledger / NAV settlement.** No direct sale; the benefit lands in soil N and
  residue, then in harvested yield/NAV at settlement. `terminateIntercrop`
  returns `costCents: 0`, so it is a free benefit path (MUL-009).
- **Exact symbols:** `applyCoverTermination`, `applyFieldOperationCompletion`,
  `applyCropWorkOrderCompletion`, `terminateIntercrop`, `plantIntercrop`,
  `coverCropNitrogenCredit`, `MULCH_BONUS_LEG`, `MULCH_BONUS_CROPS`,
  `intercropFactor`.
- **Evidence class:** source-verified.

## Gate results

Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL (free parallel
path and non-cover termination) · Observable PARTIAL (no before/after readout) ·
Settled PASS · Repeatable PASS for zoned/whole-field paths.

**Stage verdict: partially functional.** Findings MUL-009, MUL-010; the
condition-blind mulch effect is MUL-008.
