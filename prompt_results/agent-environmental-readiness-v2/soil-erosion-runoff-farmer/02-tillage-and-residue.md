# 02 — Tillage and residue choices

## Scope

Does the agent's tillage policy and residue cover actually set the erosion baseline for the season, and is every option reachable through the public tool surface?

## What the design promises

- `lat.md/crops.md#Tillage strategy and field plans` says `TILLAGE_POLICIES` publishes per-system fuel, erosion, residue and compaction multipliers; `tillagePolicyFor` reads the optional `tillageSystem`; `applyFieldOperationCompletion` applies residue retention on `till` passes; a `till` order on a no-till field is refused; residue and compaction effects also settle per tick without a till pass.
- `lat.md/tool-catalog.md` / `lat.md/tool-domains.md` place `set_tillage_system` in the field-work tool domain.

## What is implemented (source-verified)

- `TILLAGE_POLICIES` (`src/farmbench/engine/tillage-policy.ts:19`) has five systems and the erosion multiplier is carried into the model:
  - `conventional` 1.0, `reduced` 0.7, `strip_till` 0.5, `no_till` 0.25, `ridge` 0.6;
  - residue retention `0.5 / 0.65 / 0.75 / 0.9 / 0.7`;
  - fuel multipliers and compaction factors also read.
- `tillagePolicyFor` (`tillage-policy.ts:64`) defaults an unset field to conventional.
- `tillagePolicySettlement` decays residue by `2 * (1 - residueRetention)` per tick and relaxes compaction slowly; it is called every tick from `settleFieldWeatherAndSoil`.
- `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1540`):
  - `erosionRateKgHa = erosionLossKgHaPerYear({slopePct, annualRainMm: 900 + precip*10, coverPct, residueKgHa}) × tillagePolicyFor(field).erosionMultiplier`.
  - `coverPct` comes from `coverFractionForField` (0.1 bare, 0.6 stand, + residue/20000 capped by 0.2).
  - the annual rate is persisted on `field.erosionLossKgHa`.
- `TILLAGE_FORBIDDEN_OPERATIONS` (`tillage-policy.ts:71`) refuses `till`/`plow` on `no_till`/`strip_till` and `plow` on `ridge`; `createOperationWorkOrder` calls `tillageSystemForbids` and returns `TILLAGE_SYSTEM_CONFLICT`.
- `set_tillage_system` (`src/farmbench/tools/registry/field-work.ts:1845`) is `M/A/E`, validates the system name with `isTillageSystem`, and writes `field.tillageSystem`.

## Runtime probes (seed 1)

1. `set_tillage_system {fieldId: 'F-001', tillageSystem: 'no_till'}` → `OK` (`field.tillageSystem = 'no_till'`).
2. `set_tillage_system {tillageSystem: 'nonsense'}` → `VALIDATION_ERROR {system: 'nonsense'}`.
3. On no-till, `start_work_order {operation: 'till'}` → `TILLAGE_SYSTEM_CONFLICT`, data `{tillageSystem:'no_till', reason:'NO_TILL_FORBIDS_TILL'}`. The refusal is clean and names the reason.
4. Switching back to conventional, `start_work_order {operation:'till'}` → `OK` (order `WO-001`, 40 ac, 43.166 km, 7.12 ac/h). `activate_work_order {id, machineId:'row_crop_tractor_150', attachmentId:'chisel_plow_12ft', operatorId:'W-owner'}` → `OK`, status active.
5. That 40-acre order then stalls: after 8 ticks progress is 65.50% and status `paused_operator`; the tractor is again `MACHINE_LAID_UP` the next night (opening March freeze band, `isFreezingSeason(day<=45)`), so `activate_work_order` keeps returning `MACHINE_LAID_UP` unless the agent first calls `unlay_machine`. Repeating unlay+resume does not advance the order; on day 26 it is `cancelled`. `residueKgHa` and `erosionLossKgHa` stay `undefined`.

## What is broken or missing for an agent

1. **Residue cannot be chosen directly.** There is no tool or argument that sets residue cover; it only exists after harvest/tillage. On an opening field, `residueKgHa` is `undefined`, so switching from conventional to no-till changes the multiplier but not the cover, and the residue-retention lever the docs promise only starts working after a `till` pass completes — which *reduces* residue (`residueKgHa * residueRetention`). The agent's "residue cover" choice is effectively "choose a system before you have any residue". (Medium, `source-verified`)
2. **The natural till order is fragile in the freeze band.** A 40-acre till order pauses at 65.5% for operator hours; the paused tractor is auto-laid-up by the Night pass because it is no longer `active`; resuming then requires `unlay_machine` (8,500c each, runtime-confirmed for tractor and planter) and even after unlay+resume the order does not progress. It was ultimately cancelled on day 26. The agent never obtains `residueKgHa` or an erosion baseline from the pass. (Medium, `runtime-probed`)
3. **The before-first-tillage ergonomics are misleading.** `tillagePolicySettlement` will decay residue by retention even though the field has never been worked; and the erosion multiplier applies immediately from `set_tillage_system`, so an agent can "switch to no-till" and see no change in `erosionLossKgHa` until a cover exists (it stays `undefined`). (Low, `source-verified`)
4. **The published 365-day driver never uses this surface.** `runScriptedFarmYears`/`runScriptedFarmYearDays` never call `set_tillage_system` or `start_work_order('till')`; they only `plant_field` + `harvest_field`. So the reference year cannot exercise tillage/residue at all. (See `06-profit.md`.)

## Fixes

- Add an explicit `residueCoverPct`/`coverCrop` lever to a tool (e.g. a `manage_residue` or an argument on `set_tillage_system`) or allow a cover crop crop stand to set cover; document that residue accrues from harvest only.
- In `scheduler`/machinery lay-up: do not auto-lay-up a machine that has a `paused_operator` order bound (treat paused orders as busy), or have `activate_work_order` attempt `unlay` as part of the resume and report the unlay cost. Also allow the operator-hours pause to resume next morning without losing progress (progress persistence is defined; the stall is the issue).
- Have `tillagePolicySettlement` return `undefined` residue when the field has no residue to decay, and apply the erosion multiplier only when a cover/residue/crop exists.
- Add an erosion-aware scripted scenario that sets `no_till`, plants, and measures `erosionLossKgHa` so the reference year actually covers this tech tree.

## Verification

Source: `src/farmbench/engine/tillage-policy.ts`, `src/farmbench/engine/agronomy.ts` (~1540), `src/farmbench/engine/crop-operations.ts` (~1950–2070), `src/farmbench/tools/registry/field-work.ts:1845`, `src/farmbench/tools/registry-work-orders.ts:992`.

Probe log: `/tmp/probe_till.ts`, `/tmp/probe_till2.ts`, `/tmp/probe_till4.ts`, `/tmp/probe_erosion_till.ts` (temporary).

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **reachable, but the baseline-setting pass is not reliably completable**
