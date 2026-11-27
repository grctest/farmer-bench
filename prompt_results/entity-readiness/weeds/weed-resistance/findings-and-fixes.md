# Findings and fixes — `weed-resistance`

Severity-ranked from current `src/` only. No Critical finding: no state corruption, harness crash or money mint was found in source for this entity. Runtime is not re-probed.

| Sev | ID | Finding |
|---|---|---|
| High | F-01 | `projectResistanceTrajectory` advisory-only with zero production callers |
| High | F-02 | +0.05 tank-mix conflict increment dead in every live path |
| High | F-03 | `RESISTANCE_UNDERDOSE_INCREMENT` live only in `realism_v1`; standard path hard-codes `underDosed:false` |
| High | F-04 | Herbicide ladder tier unreachable; weed-pass charge tool diverges from completion tool |
| High | F-05 | `field.sprayApplications` under-dose bump never reaches `fieldMoaResistance` despite comment |
| Medium | F-06 | No resistance alert in daily observation |
| Medium | F-07 | `sprayThresholdBlock` passes without fresh scouting |
| Medium | F-08 | No resistance invariant, NAV bucket or economic evidence |
| Low | F-09 | `scoutingVisibleResistance` and `weedLadderCostOrdering` have zero callers |

## F-01 (High) — `projectResistanceTrajectory` advisory-only

**Evidence.** grep over `src/farmbench/**/*.ts` finds only the definition at `src/farmbench/engine/pests.ts#projectResistanceTrajectory:651-686`; no tool, handler or barrel re-exports it, and `src/farmbench/engine/scoring.ts#scoreFarmRun:930` has no resistance bucket. The live trajectory is `src/farmbench/engine/agronomy.ts#fieldMoaResistance:287-335`.

**Exact fix.** Expose the projection as a clearly-labelled advisory read tool, or seed the season-opening resistance from the prior year's persisted work orders so the projection equals settlement. Do not credit it without a caller.

**Regression — positive.** Call the chosen surface and assert the trajectory equals repeated `resistanceFactorAfterSpray` for identical inputs.

**Regression — negative.** Assert no ledger posting or NAV delta is attributed to the projection alone.

## F-02 (High) — +0.05 tank-mix increment dead

**Evidence.** `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray:1451` adds 0.05 when `tankMixConflict` is true. Every live caller passes false: `src/farmbench/engine/agronomy.ts:326` and `src/farmbench/engine/spatial-nutrients-spray-health.ts:864`. `spray_field` accepts `tankMixIds` and rejects incompatible mixes at `src/farmbench/tools/registry-work-orders.ts:1481-1491`, but no code derives a conflict flag from them. grep over `src/farmbench/**/*.ts` shows no `tankMixConflict: true`.

**Exact fix.** Derive `tankMixConflict` from `effectData.tankMixIds` in `fieldMoaResistance` (standard) and from the zone mix in `sprayOutcomeForCell` (realism_v1), using the same incompatibility predicate as `createSprayWorkOrder`.

**Regression — positive.** Book two antagonist mixes in the same mode and assert resistance rises by 0.05 per conflict beyond the streak increment.

**Regression — negative.** Rotate mode with a compatible full-rate mix and assert resistance stays at the streak floor.

## F-03 (High) — Under-dose increment confined to realism_v1

**Evidence.** `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` at `src/farmbench/engine/application-constraints.ts:1424`. `src/farmbench/engine/agronomy.ts:324` hard-codes `underDosed:false`, so the standard whole-field path cannot trigger it; only `src/farmbench/engine/spatial-nutrients-spray-health.ts:857-865` derives it from `subLabelRateOutcome`. The prompt advertises the increment unconditionally.

**Exact fix.** In `fieldMoaResistance`, derive `underDosed` from each completed spray's applied rate versus the catalog label max rate, matching `sprayOutcomeForCell`.

**Regression — positive.** Complete two under-rate same-mode sprays under `standard` and assert resistance rises by 0.15 + streak increment.

**Regression — negative.** Complete a full-label-rate rotated spray and assert resistance stays at 0.

## F-04 (High) — Herbicide tier unreachable / charge divergence

**Evidence.** `src/farmbench/engine/application-constraints.ts#weedToolForOrder:807-832` returns only `weeder`/`hoe`; `WEED_TOOL_ECONOMICS.herbicide` (2,800¢/ac, :1338-1342) is never selected. `src/farmbench/engine/agronomy.ts#weedCompletionCharges:357-362` charges from raw `configuredAttachmentId` while completion uses `weedToolForOrder` at `src/farmbench/engine/crop-operations.ts:1281-1284`. Chemical passes price from catalog product × caller rate (`src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder:1348-1383,1493`).

**Exact fix.** Make `weedCompletionCharges` call `weedToolForOrder(state, order)` and derive chemical cost from the published herbicide tier where the ladder is advertised.

**Regression — positive.** Bind a row hoe via `attachmentEquipmentId` and assert a 1,400¢/ac charge matching the completion efficacy tier.

**Regression — negative.** Submit a caller tool string naming no owned machine and assert the charge stays at the owned-implement tier.

## F-05 (High) — Under-dose `sprayApplications` bump never reaches resistance

**Evidence.** `src/farmbench/engine/crop-operations.ts:735-763` computes `resistanceBump` from `subLabel.resistanceIncrement` and adds it to `field.sprayApplications`, with a comment claiming it feeds "the resistance model in agronomy (sprayApplications * 0.05, cap 0.5)". `src/farmbench/engine/agronomy.ts#fieldMoaResistance:287-335` reads only work orders; grep shows `field.sprayApplications` is read only by `src/farmbench/tools/registry/observability.ts:671` and zone logic. The bump is inert for standard resistance.

**Exact fix.** Either include `field.sprayApplications` as a resistance term in `fieldMoaResistance` (with the documented cap) or delete the misleading bump and derive resistance solely from work orders.

**Regression — positive.** Under-dose a spray and assert the standard field factor rises by the documented 0.05-per-extra-pass amount.

**Regression — negative.** Assert a full-rate spray produces no `sprayApplications`-driven resistance delta.

## F-06 (Medium) — No resistance alert

**Evidence.** grep over `src/farmbench/engine/observe-alerts.ts` finds no resistance kind; `src/farmbench/engine/observe.ts#buildObservation:2170` has no resistance field. Only `scout_field` advice (field-work.ts:630-640) and a rejected spray disclose it.

**Exact fix.** Add a `resistance_limit` alert in `observe-alerts.ts` sourced from `sprayResistanceDecision` with `enablingTool: 'scout_field'`, and feed it through `buildObservation`.

**Regression — positive.** Seed repeated same-mode sprays and assert the observation carries a resistance alert.

**Regression — negative.** Assert a rotated full-rate program emits no resistance alert.

## F-07 (Medium) — Scout threshold gate bypassable

**Evidence.** `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock:95-127` evaluates only an existing fresh scout record; `src/farmbench/tools/registry/field-work.ts:140-149` still books the spray with none.

**Exact fix.** Require fresh scouting or compute the threshold inline; return `SCOUT_REQUIRED` with `enablingTool: 'scout_field'` when absent.

**Regression — positive.** Attempt an unscouted spray and assert `SCOUT_REQUIRED` with unchanged state.

**Regression — negative.** Scout below threshold and assert `BELOW_ACTION_THRESHOLD`; re-scout above and assert booking proceeds.

## F-08 (Medium) — No invariant, NAV bucket or economic evidence

**Evidence.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants:98` has no resistance check (the helper clamps internally); `src/farmbench/engine/scoring.ts#scoreFarmRun:930` has no resistance bucket; the committed reference (`README.md:3-5`, `docs/reference/scripted-year-baseline.json`) has no resistance lane.

**Exact fix.** Add a bounded resistance assertion in the field invariant pass and a resistance lens in `COUNTERFACTUAL_LENSES` with a careful/control NAV delta.

**Regression — positive.** On a profitable seed, assert the rotated-mode arm outranks the repeated-mode arm.

**Regression — negative.** Assert a no-spray path stays byte-identical to the current baseline hash.

## F-09 (Low) — Dead helpers

**Evidence.** `src/farmbench/engine/application-constraints.ts#scoutingVisibleResistance:1456` and `#weedLadderCostOrdering:1359` have zero production callers (grep: definitions only).

**Exact fix.** Call them from scouting advice or remove them.

**Regression — positive.** Scout a high-resistance weedy field and assert the advice names the ladder and the visible resistance band.

**Regression — negative.** Assert no ladder or resistance band is published when no crop stand exists.
