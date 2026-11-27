# Findings and fixes — `herbicide-carryover`

Severity-ranked from current `src/` only. No Critical finding: no state corruption, harness crash or money mint was found in source for this entity. Runtime is not re-probed.

| Sev | ID | Finding |
|---|---|---|
| High | F-01 | Decay call omits `days`; residue clears ~4× faster than the advertised daily rate |
| High | F-02 | No planting-decision gate consumes the residue (plant-back uses a separate label stamp) |
| High | F-03 | Herbicide ladder tier unreachable; weed-pass charge tool diverges from completion tool |
| Medium | F-04 | No carryover readout in observation or scouting, and no alert |
| Medium | F-05 | No field-level carryover invariant bound; scattered `0` literal |
| Medium | F-06 | `sprayThresholdBlock` passes without fresh scouting |
| Medium | F-07 | No carryover-specific economic evidence in the committed reference |
| Low | F-08 | `weedLadderCostOrdering` and `scoutingVisibleResistance` have zero callers |

## F-01 (High) — Decay cadence four times the advertised daily rate

**Evidence.** `src/farmbench/engine/soil.ts#decayHerbicideCarryover:1206-1222` defines `daily = min(0.5, 0.02 + organicMatterPct×0.006)` and `current×(1−daily)^days`, documented as nightly decay. `src/farmbench/engine/agronomy.ts:886-889` calls it with only two arguments, so `days` defaults to 1. Agronomy runs 4 ticks/day (`src/farmbench/engine/agronomy.ts#AGRONOMY_TICKS_PER_DAY:226`). At 3% organic matter the effective daily factor is `(1−0.038)^4 ≈ 0.857` (≈14.3%/day) instead of the advertised 3.8%/day.

**Exact fix.** Pass `days: 1 / AGRONOMY_TICKS_PER_DAY` at agronomy.ts:886-889 (matching `advanceWeedSeedbank` at :882), or restrict the decay call to the night phase only.

**Regression — positive.** At fixed organic matter, tick one simulated day (4 ticks) and assert `carryover_after = carryover_before × (1−daily)`.

**Regression — negative.** Assert the current four-tick result does not equal the one-day formula, proving the cadence bug is observable.

## F-02 (High) — No planting gate consumes carryover

**Evidence.** `src/farmbench/engine/crop-operations.ts:780-797` stamps `plantBackUntilDay`/`plantBackRequiredDays` from the label interval; `src/farmbench/tools/registry-work-order-planting.ts:693-696` enforces `spray_plant_back` from that stamp. `herbicideCarryover` is never read in any planting handler (grep shows hits only in agronomy.ts, crop-completion.ts, crop-operations.ts:803, field-state.ts, yield.ts, observability.ts). At `crop-completion.ts:725` it silently multiplies planting fitness by `(1 − 0.15×carryover)`.

**Exact fix.** In the planting work-order gate, derive a carryover interval or refusal from `field.herbicideCarryover` (e.g. `CARRYOVER_PLANT_BLOCK = 0.3`) alongside the label plant-back stamp, with an explicit code and `enablingTool`.

**Regression — positive.** Spray a high-rate labelled pass, then attempt planting while residue is above the threshold and assert a specific carryover block with no state change.

**Regression — negative.** Plant after residue decays below the threshold and assert booking proceeds with only the small fitness haircut.

## F-03 (High) — Herbicide ladder tier unreachable / charge divergence

**Evidence.** `src/farmbench/engine/application-constraints.ts#weedToolForOrder:807-832` returns only `'weeder' | 'hoe'`; `WEED_TOOL_ECONOMICS.herbicide` (2,800¢/ac, :1338-1342) is never selected for a weed order. `src/farmbench/engine/agronomy.ts#weedCompletionCharges:357-362` charges from raw `configuredAttachmentId`, while completion uses `weedToolForOrder` at `src/farmbench/engine/crop-operations.ts:1281-1284`. Chemical passes price from catalog product × caller rate (`src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder:1348-1383,1493`).

**Exact fix.** Have `weedCompletionCharges` call `weedToolForOrder(state, order)` and make chemical cost authoritative from `WEED_TOOL_ECONOMICS.herbicide` where the ladder is published.

**Regression — positive.** Bind a row hoe via `attachmentEquipmentId` and assert the posted charge is 1,400¢ × acres.

**Regression — negative.** Submit a caller-supplied tool string naming no owned machine and assert the charge stays at the owned-implement tier.

## F-04 (Medium) — No carryover observation or alert

**Evidence.** `src/farmbench/tools/registry/observability.ts:670` is the only readout; grep over `src/farmbench/engine/observe.ts`, `observe-views.ts` and `observe-alerts.ts` finds no carryover field or alert kind; `src/farmbench/tools/registry/field-work.ts:605-641` scout output omits it.

**Exact fix.** Add a `herbicideCarryover` readout to `buildFieldView` in `observe-views.ts` and a `carryover_risk` alert kind in `observe-alerts.ts` with `enablingTool: 'get_field_status'`.

**Regression — positive.** Assert a high-residue field produces a carryover alert in the daily observation.

**Regression — negative.** Assert a never-sprayed field emits no carryover alert and the alert slice is unchanged.

## F-05 (Medium) — No carryover invariant bound

**Evidence.** `src/farmbench/engine/state/field-state.ts:104-105` declares the optional number; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:98,452-460` checks soil but not carryover; the `0` default is repeated at agronomy.ts:887, crop-completion.ts:725, crop-operations.ts:803, yield.ts:347.

**Exact fix.** Add `optionalNonNegative(field.herbicideCarryover, 1)` to the field pass in `assertStateInvariants` and centralize the default in one constant.

**Regression — positive.** Inject a valid 0.4 residue and assert the invariant passes across a year boundary.

**Regression — negative.** Inject `1.6` or `NaN` and assert `assertStateInvariants` throws.

## F-06 (Medium) — Threshold gate bypassable

**Evidence.** `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock:95-127` only evaluates a scout record when one exists; `src/farmbench/tools/registry/field-work.ts:140-149` still books the spray without one.

**Exact fix.** Require fresh scouting or compute the threshold inline; return `SCOUT_REQUIRED` with `enablingTool: 'scout_field'` when absent.

**Regression — positive.** Attempt an unscouted spray and assert `SCOUT_REQUIRED` with unchanged state.

**Regression — negative.** Scout below threshold and assert `BELOW_ACTION_THRESHOLD`; re-scout above and assert booking proceeds.

## F-07 (Medium) — No carryover economic evidence

**Evidence.** The committed reference (`README.md:3-5`, `docs/reference/scripted-year-baseline.json`) has no carryover lane; `CHANGELOG.md` records no carryover-specific settlement change.

**Exact fix.** Add a carryover lens to `COUNTERFACTUAL_LENSES` that varies spray residue and asserts a careful/control NAV delta.

**Regression — positive.** On a profitable seed, assert the careful arm outranks the control arm.

**Regression — negative.** Assert a no-spray path stays byte-identical to the current baseline hash.

## F-08 (Low) — Dead helpers

**Evidence.** `src/farmbench/engine/application-constraints.ts#weedLadderCostOrdering:1359` and `#scoutingVisibleResistance:1456` have zero production callers (grep: definitions only).

**Exact fix.** Call them from scouting advice or remove them.

**Regression — positive.** Scout a weedy field and assert the cheapest-first ladder is published in advice.

**Regression — negative.** Assert no ladder ordering is published when no crop stand exists.
