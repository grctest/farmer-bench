# Verification -- compaction-and-trafficability farmer

## What was verified

- `soilTrafficabilityReason` (`soil.ts:464`) is the live source for `isTrafficable`
  (`:677`); the agronomy Night pass persists `field.trafficable` from live soil plus
  tile-reopen, flood and override (`agronomy.ts:1412`-`:1416`, `:1506`).
- Gates differ by operation: plant requires cached+live (`registry-work-order-planting.ts:797`),
  harvest and scheduler use cached only (`registry-work-order-harvest.ts:302`,
  `scheduler/index.ts:613`).
- `trafficOverride` only adds wear/fuel (`machinery.ts:214`, `:236`).
- Tile drainage has live Night callers: `applyTileBlowout` (`agronomy-field-weather.ts:191`),
  `tileBlowoutProbability` (`:97`), `dailyTileDrainageMm` via `drainFieldWater`
  (`tile-drainage.ts:244`), `tileReopensField` (`agronomy.ts:1405`); `repairTileBlowout`
  (`tile-drainage.ts:591`). CT-03 (prior) resolved.
- Work windows advance at Night from `createLaborSystem` (`labor-system.ts:506`);
  `workWindowForDay`/`assessWorkWindow`/`workWindowGateForOrder` are live
  (`work-windows.ts:94`, `:189`, `:340`).
- Tillage policies are wired (`tillage-policy.ts:23`, `:68`).
- `compactionUplift` (`soil-grading.ts:97`) is persisted by completion and priced through
  `compactionYieldFactor` (`:221`), distinct from advisory projection ids (`:133`-`:134`).

## What was not verified

- No runtime dispatch, no 365-day season, no NAV reconciliation. Runtime: **not re-probed**.
- Whether the drainage capital pays back within the horizon.
- Exact Night mutation gating for `install_tile`/`apply_lime`-style mutations.

## rg / grep queries used

- `trafficOverride|traffic_override|isTrafficable\(|soilTrafficabilityReason\(`
- `export function isTrafficable|export function soilTrafficabilityReason|export function workWindowGate|...`
- `applyTileBlowout\(|dailyTileDrainageMm\(|effectiveDrainageCoefficientMmPerDay\(|tileBlowoutProbability\(`
- `drainageTrafficabilityGain|drainedWaterloggingFactor|tileReopensField`
- `advanceWorkWindowNight|workWindowForDay\(|manage_work_windows|workWindowAlerts\(`
- `trafficable` (scoped to `src/farmbench/engine`)

## Evidence summary

Material claims are **source-verified** (file:line). No claim is runtime-probed or
committed-artifact. Economic verdict: **not established**.

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

Re-verified against current source (read/grep/glob only; no bash, no tests, no
dispatcher probe; runtime not re-probed under the fixed setup):

- CT-01: plant `registry-work-order-planting.ts:797-807` still checks cached
  `field.trafficable` **and** live `soilTrafficabilityReason`; harvest
  `registry-work-order-harvest.ts:302-304,689-691` and scheduler
  `scheduler/index.ts:613-618,893,1156,1626,1706` still check cached only.
- CT-02: `trafficOverride` remains an unbounded caller boolean whose only cost is
  the 1.5x wear (`machinery.ts:187,214`) and +0.1 fuel (`:189,236`).
- CT-03: the current open finding is `field?.trafficable ?? true` at
  `scheduler/index.ts:613`. Clarification: the "CT-03 (prior) resolved" line
  above refers to the earlier tile-drainage Night-caller issue; it is a
  different defect that reused the same ID, not evidence that the open CT-03 is
  fixed.

Could not re-verify without runtime: whether the divergent gates change a
365-day outcome, drainage payback, and Night mutation gating for
`install_tile`/`apply_lime`. New findings: none.

Search queries used (in addition to those above): `FIELD_NOT_TRAFFICABLE`,
`trafficOverride` scoped to `src/farmbench/engine` and the work-order registry
files, `trafficable`.

Evidence classes: all enhancement claims source-verified; 0 runtime-probed.
