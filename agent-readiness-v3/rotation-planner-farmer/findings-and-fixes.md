# Findings and fixes — rotation-planner farmer (v3)

Severity-ranked. Status: **NEW** = discovered in this fresh audit; **still-open** = present in current code; **FIXED** = re-verified working in the current tree. There is no v1/v2 rotation-planner folder, so "current status of every v1/v2 finding" is not applicable; cross-cutting residuals already reported by sibling v3 audits are noted where relevant.

---

## F-02 — NEW — High — Whole-farm plan amendment crashes the next tick

**Evidence (probe, seed 1).** `record_farm_plan({...,amend:true})` returned OK with plan `{id:'FARMPLAN-0-2', revision:1, supersedes:'FARMPLAN-0-1', yearIndex:0}`; the next `end_phase` threw `TypeError: farm plan FARMPLAN-0-2 is invalid`. A single (non-amended) plan advanced cleanly in the same probe.

**Root cause.** `recordFarmPlan` appends a second plan for the current year when `amend:true` (`src/farmbench/engine/farm-plan.ts:110-118`, revision/supersedes at 138-143); `assertFarmPlanState` rejects any duplicate `yearIndex` (`src/farmbench/engine/state/invariants-extra.ts:1325`) and throws at `invariants-extra.ts:1340`. `assertStateInvariants` runs on every tick (`src/farmbench/engine/state/invariants.ts:104`). The amend and invariant contracts contradict.

**Fix.** In `assertFarmPlanState` (`invariants-extra.ts:1313-1344`), replace the `years.has(plan.yearIndex)` uniqueness rule with a per-year revision check (at most one plan per year with no `supersedes`), so multiple revisions per year are valid. Add a regression test: file → amend → `end_phase` must succeed. Cross-referenced by `agent-readiness-v3/crops-only-farmer/findings-and-fixes.md` N-06.

---

## F-01 — still-open — Critical — No profitable fixed-seed season

**Evidence.** `docs/reference/scripted-year-baseline.json`, seed 1: opening NAV 26,586,000c → terminal 20,951,406c, profit −5,634,594c (−$56,345.94), `harvestedCropLots: 1`, 365 days, `outcome:"completed"`. Root `README.md:3-7` states the crop quality/yield factors are partial and uncalibrated and the scripted year is not a profitability claim.

**Fix.** External fixed-cost/yield calibration; publish a profitable reference seed before treating the strategy as playable. No local sequencing constant fixes this.

---

## F-03 — still-open — High — No acceptance/diversity/years-since readouts

**Evidence.** `listTools()` (401 tools) has no crop-rotation tool (`check_rotation` at `src/farmbench/tools/registry/housing.ts:590` is pasture rotation). `get_field_status` returns raw `fieldHistory` only (`src/farmbench/tools/registry/observability.ts:171`). `FieldObservation` has no history field (`src/farmbench/engine/observe.ts:169`, built at 648). `rotationAcceptance`/`rotationDiversityIndex`/`yearsSinceHistoryCrop` have no tool/observation caller (`field-history.ts:66/120/32`).

**Fix.** Add `get_field_rotation` (observability.ts) and optional history/diversity fields to `FieldObservation` (observe.ts:169/648); expose `ROTATION_INTERVAL_YEARS` (`crop-quality.ts:466`) in `get_crop_guide`.

---

## F-04 — still-open — High — Sequence is cosmetic within one 365-day season

**Evidence.** Harvest appends history after the crop's quality accrual and at the same `yearIndex` (`src/farmbench/engine/crop-completion.ts:1037/1060`); seed-1 probe wrote `[{cropId:'corn',yearIndex:0,yieldPerAcre:0}]` only after harvest. Reference year harvests one lot. Multi-year rollover was observed only after day 364.

**Fix.** Feed already-harvested current-year history into the next planting's initial management quality at the plant settlement path (or allow an in-year second crop / score over multiple years). Add a two-year A/B probe as acceptance evidence.

---

## F-05 — still-open — Medium — Continuous-corn yield ceiling is dead

**Evidence.** `continuousCornYieldFactor` (`src/farmbench/engine/yield.ts:177`, constants at 168-174) returns `[1,0.95,0.90,0.85]` for years 1–4 but has no caller in settlement; `crop-completion.ts:722-759` uses `yieldPotential` → `biologicalYield` → `harvestedYield` only. `lat.md/crops#Yield and harvest` claims the ceiling applies.

**Fix.** Multiply harvest yield by `continuousCornYieldFactor(consecutiveCornYears)` in `crop-completion.ts` (derive consecutive years from `field.fieldHistory` / `rotationAcceptance`), with a two-year corn test.

---

## F-06 — still-open — Medium — Zone-history rotation path unwired

**Evidence.** `zonedRotationPenaltyFactor` reads `field.zoneHistories` (`field-history.ts:360-366`), but no gameplay code writes that seam (`src` search: only type declaration `state/field-state.ts:91`, invariants, helpers). Zone harvests update `zone.priorCropHistory` (`crop-zones.ts:645/677/860`; `appendZoneHistory` 881) and `crop-zone-commit.ts:163-165/193-195` passes `priorHistory` into `plantZone`, but never merges into field history/zoneHistories. `rotationPenaltyForZone` (`crop-zones.ts:901`) is never called during `advanceAllZones` (`agronomy.ts:1039-1046`). Probe: zoned field with empty `zoneHistories` → penalty 1; zone-less field → 1 by design.

**Fix.** Write `field.zoneHistories` from `zone.priorCropHistory` at zone harvest (use `withFieldAndZoneHistory`, `field-history.ts:262`), apply `rotationPenaltyForZone` inside zone growth, and keep `mergeFieldZoneHistoriesToField` (`field-history.ts:234`) as the field roll-up.

---

## F-07 — NEW — Medium — `record_crop_plan` numeric args are camelCase-only

**Evidence.** Probe with snake_case numeric keys returned a plan/budget with all numeric fields `0`, status OK, no warning; camelCase probe produced the expected 21000c/acre budget. Handler: `num('plannedAcres')` etc. with `0` default (`src/farmbench/tools/registry/field-work.ts:1248-1260`); only string ids use `stringArgAny` aliases. `lat.md/tool-domains#Argument normalization` documents aliases as id-only.

**Fix.** Add alias-aware numeric reads (`numAny(input,'plannedAcres','planned_acres')`, etc.) in `field-work.ts:1248-1260` or extend `TOOL_ARG_ALIASES` in `registry-types.ts`; reject zero-acre/zero-yield plans.

---

## F-08 — still-open — Medium — Crop-plan amendment is a silent replace with no variance

**Evidence.** `recordCropPlan` filters out the prior same-field/year plan before appending (`src/farmbench/engine/crop-plan.ts:155-159`); probe re-record produced `CROPPLAN-0-2` with no revision/supersedes. `cropPlanBudget` supports `reference` variance fields (`crop-plan.ts:56-79, 114-122`) but both tools call it with no reference (`field-work.ts:1271/1297`). Whole-farm amend exists but crashes (F-02).

**Fix.** Add `revision`/`supersedes` + `amend` to `CropPlan`/`recordCropPlan` (mirroring `farm-plan.ts:110-143`), and a `get_field_plan_variance` tool that passes a baseline reference to `cropPlanBudget`.

---

## F-09 — still-open — Low — `rotationAcceptance` is advisory only

**Evidence.** `rotationAcceptance` always returns `accepted:true` (`src/farmbench/engine/field-history.ts:110`) by documented free-will design (`field-history.ts:61-65`); tight corn still returns a penalty and reasons.

**Fix.** Either document that acceptance is advisory, or add an opt-in `strictRotation` flag to `plant_field` that rejects when `penaltyFactor < 1`.

---

## F-10 — FIXED — Info — Tight-rotation quality penalty is genuinely wired

**Verification.** `refinedRotationQualityFactor` is applied to `managementQuality` on every field tick (`src/farmbench/engine/agronomy.ts:1002`), with zone-aware factor at `agronomy.ts:1006` and `soilMemoryYieldFactor` at `agronomy.ts:854`. Probe: four-year corn `refinedQ=0.781` (`pathogen=1`, `weed=0.38`) vs diverse `1.019` (`pathogen=0`, `weed=0.03`). Helpers: `src/farmbench/engine/crop-quality.ts:275/304-305/508/533`, `field-history.ts:338/360`. No fix needed; this is the one functioning part of the strategy's edge (in multi-year runs).

---

## F-11 — FIXED — Info — Core planning/orientation/settlement surface works on seed 1

**Verification.** Probes confirmed: `get_field_status` with `fieldHistory` (`observability.ts:91/171`); camelCase `record_crop_plan`/`get_field_budget` with correct budget (`field-work.ts:1240/1280`, `crop-plan.ts:76/127`); `set_tillage_system` writes `field.tillageSystem` (`field-work.ts:1156`); `plant_field` auto-activates a work order (WO-001 active → complete, stand emergence); `harvest_field` with `machine_id` + `operator` settles and writes history; 1460-tick year with rollover to `yearIndex:1`. No fix needed.
