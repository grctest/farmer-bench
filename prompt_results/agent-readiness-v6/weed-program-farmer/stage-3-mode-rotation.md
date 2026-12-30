# Stage 3 — Mode rotation

**Scope:** `spray_field` plus activation across sequential passes; verify
mode-of-action recording, same-mode streaks, rotation resets, under-dose and
tank-mix increments, the resistance gate, and completed-order truth.

**Stage result (static):** modes are recorded, streaks and accumulation are
rebuilt from completed orders, rotation resets the streak, the gate refuses at
≥ 0.9, and completed-order truth is the only authority. Not runtime-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Exposed — `spray_field` | `field_work`, order 15, phase `M/A/E`; required `product_id`, `rate_l_ac`; setup/ticket/strict args | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `REQUIRED_TOOL_ARGS.spray_field` in `registry.ts` | source-verified |
| Exposed — `activate_work_order` | `scheduler`, order 12, phase `M/A/E`; binds machine + operator, re-checks capacity | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Reachable | `spray_field` needs crop_protection inventory (else `QUEUED` + `order_input`), a sprayer, operator certifications and specialty; rate ceilings and scouting/consult/resistance gates can refuse | `createSprayWorkOrder`; `sprayThresholdBlock` | source-verified |
| Mode authority | `applySprayLabelChecks` returns `modeOfAction = productMode(productId)`; `withRecordedSprayMode` stamps it onto the order's `effectData` | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`; `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode`; `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE` | source-verified |
| Mode values | `herbicide-broadleaf → broadleaf`, `herbicide-grass → grass`, `insecticide-generic → insecticide`, `fungicide-generic/blight → fungicide` | `PRODUCT_MODE` | source-verified |
| Same-mode streak and reset | `fieldMoaResistanceDetail` rebuilds resistance per field from completed orders in completion order; rotating to a different mode resets `streak` to 1; a new crop year resets the current-year streak while carrying prior-year resistance | `src/farmbench/engine/agronomy.ts#fieldMoaResistance`, `#fieldMoaResistanceDetail` | source-verified |
| Increments | `resistanceFactorAfterSpray`: under-dose +0.15, `sameModeStreak >= 2` adds `0.1 * (streak − 1)`, tank-mix conflict +0.05, clamped 0..1 | `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `#RESISTANCE_SAME_MODE_TRIP = 2`, `#RESISTANCE_UNDERDOSE_INCREMENT = 0.15` | source-verified |
| Under-dose / tank-mix inputs | `sprayResistanceFlags` reads `subLabelRateOutcome(rate, maxRate)` and `firstTankMixConflict`; the booking also refuses `TANK_MIX_INCOMPATIBLE` for a conflicting pair | `agronomy.ts#sprayResistanceFlags`; `application-constraints.ts#firstTankMixConflict` | source-verified |
| Resistance gate | `sprayResistanceDecision` blocks when peak ≥ `RESISTANCE_SPRAY_GATE` (0.9); `sprayThresholdBlock` returns `RESISTANCE_LIMIT` with `enablingTool: scout_field` | `field-work-resistance.ts#sprayResistanceDecision`, `#sprayThresholdBlock` | source-verified |
| Mechanical relief | each completed `weed` operation reduces every mode by 0.1 (`MECHANICAL_RESISTANCE_RELIEF_PER_PASS`) | `agronomy.ts#fieldMoaResistanceDetail` | source-verified |
| Completed-order truth | `fieldMoaResistanceDetail` filters `status === 'complete'` and `lastProgressTick` a number; `priorYearSpraysByMode` uses the max completion year as the current year | `agronomy.ts` | source-verified |
| Executed — booking checks | scouting freshness (45 days) / below-threshold / consult conflict / resistance; label rate exceeded (`LABEL_RATE_EXCEEDED`), duplicate product (`DUPLICATE_SPRAY`), changeover, expired stock, inventory | `field-work.ts` `spray_field` invoke; `createSprayWorkOrder` | source-verified |
| Engine mutation | `applySprayWorkOrder` writes `sprayApplications`, `sprayRateByProduct`, `plantBack*`, `herbicideCarryover`, `sprayDamage`, `weedSeedbank`, `rei` | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`; called from `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Scheduler/Night caller | `applyCropWorkOrderCompletion` runs on the completion tick; the Night agronomy pass posts the weed-control charge via `weedCompletionCharges` | `scheduler/index.ts`; `agronomy.ts` | source-verified |
| Persisted state | order `effectData.modeOfAction`, `lastProgressTick`, `status`; `field.herbicideCarryover`, `weedSeedbank`, `sprayRateByProduct`, `plantBack*` | `crop-operations.ts`; `field-state.ts` | source-verified |
| Invariants | `assertFieldChemicalState` bounds `fieldMoaResistance` 0..1 plus seedbank/carryover | `invariants.ts#assertFieldChemicalState` | source-verified |
| Observation/alert | `weedRisk.resistance` + alerts; `fieldDecisionProjection.sprayResistance` publishes `sameModeResistance`, `distinctModes`, `sameModeStreak`, `lastModeResistance`, `nextSameModeFactor`, `resistanceGate: 0.9`, `blocked`, `lastSpray`; `weedManagementAlerts` emits `weed:*:resistance` | `observability.ts#weedRiskView`; `observe-alerts.ts`; `observe-views.ts` | source-verified |
| Ledger/NAV | `weedCompletionCharges` prices a completed spray by the resolved weed profile (`pestTreatmentChargeCents`) with structured order tags for dedupe (`weedChargeOrderTag`) | `agronomy.ts#weedCompletionCharges`, `weedChargeOrderTag`, `ledgerRecordsWeedOrder`; `pests.ts#pestTreatmentChargeCents` | source-verified |
| Rejection non-destructive | all gates return a refusal with the original state and an explicit code/enabling tool | `field-work.ts`, `field-work-resistance.ts` | source-verified |

## Trace notes

- **Rotation works as designed.** Sequence `spray(broadleaf) → spray(grass)`
  leaves each mode's own accumulator independent and resets the streak; two
  consecutive `broadleaf` passes push the streak to 2 and add 0.10 on top of any
  under-dose increment.
- **Year boundary.** A new crop year resets the *current-year* streak (the
  current-year loop is empty) but prior-year accumulated resistance is still
  loaded and applied, so the treadmill compounds across seasons.
- **Completed-order truth.** The gate reads only `complete` orders with a
  numeric `lastProgressTick`; a queued/proposed spray cannot raise resistance.
- **`sprayApplications` double-count note.** The completion also increments
  `sprayApplications` by `1 + resistancePasses` where `resistancePasses = 1`
  when the under-dose / low-efficacy bump applies. `fieldMoaResistance` does
  not read `sprayApplications`; it rebuilds from the flags, so the two
  representations are independent (noted, not a defect).

## Gaps

- Only two herbicide modes exist (`broadleaf`, `grass`), so the rotation
  alternates between two chemistry classes; a third mode would need a new
  catalog product.
