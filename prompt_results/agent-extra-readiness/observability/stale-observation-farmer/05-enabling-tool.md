# 05 — Enabling tool

## Scope

Confirm a stale or unusable reading names the tool that can refresh or apply
it, on every surface the agent sees.

## What the docs promise

- `lat.md/crops.md#Precision imagery and decision support`: `imageryAlerts`
  surfaces stale readings; `applyImageryPrescription` refuses a stale order
  (`PRECONDITION_FAILED`) and a field with no management zones
  (`NO_MANAGEMENT_ZONES`, enabling `soil_test` in precision-grid mode).

## What the code does (source-verified)

- `engine/imagery.ts#imageryAlerts` sets `enablingTool: 'order_imagery'` on
  every alert (line 378).
- `engine/observe-views.ts#imageryObservation` sets the field-slice
  `enablingTool` to `apply_imagery_prescription` when fresh and
  `order_imagery` when stale (line 4902).
- `tools/registry/imagery.ts#get_imagery_status` publishes a top-level
  `enablingTool: 'order_imagery'` and the alert list (lines 75–110).
- The engine rejection payloads are correct:
  - stale order → `{code: 'PRECONDITION_FAILED', data: {reason: 'imagery
    reading has expired; re-order before prescribing', enablingTool:
    'order_imagery'}}` (`engine/imagery.ts:277`);
  - unzoned field → `{code: 'NO_MANAGEMENT_ZONES', data: {fieldId,
    enablingTool: 'soil_test', args: {samplingMode: 'precision_grid'},
    reason: …}}` (`engine/imagery.ts:295`).
- **The tool wrapper drops both payloads.** `tools/registry/imagery.ts:68`
  returns `{state, code: result.code, data: {orderId}}` on any rejection, so
  the agent receives `PRECONDITION_FAILED` with no `reason` and no
  `enablingTool` (see **F1**).
- Insufficient-funds rejections in `orderImagery` and
  `applyImageryPrescription` carry no enabling tool, unlike `scout_field`
  which returns `enablingTool: 'borrow_operating_line'` (see **F5**).

## Probe evidence (`--seed 1`)

- `probes/probe-03-stale-alert-timing.seed1.out` day 16:
  `apply_imagery_prescription` → `{ok: false, code: 'PRECONDITION_FAILED',
  data: {orderId: 'IMG-F-001-0-1-1'}}` — the wrapper replaced the engine
  payload, so `enablingTool: order_imagery` and `reason` are lost.
- Same probe, days 13–15: the observation alert and field slice both carry
  `enablingTool: order_imagery` / `apply_imagery_prescription` respectively,
  so the agent still *can* discover the tool from the observation or
  `get_imagery_status`.
- `probes/probe-04-action.seed1.out`: removing both zone seams from `F-001`
  is rejected by the dispatcher with `VALIDATION_ERROR`
  (`field F-001 zones must list 1..6 zones`) before the tool runs, confirming
  the `NO_MANAGEMENT_ZONES` branch is unreachable via the public surface in the
  shipped single mode (**F3**).

## Verdict

**Partial pass.** The stale alert, the observation field slice and
`get_imagery_status` all name the enabling tool. The rejected-prescription
envelope does not: the registry wrapper drops the engine's `enablingTool` and
`reason` payloads. Fix is one line in
`src/farmbench/tools/registry/imagery.ts:68` (spread `result.data`).



## Post-fix status (2026-12-31)

F1 was already fixed in the current tree (the tool wrapper spreads the engine
payload); F5 is now fixed too. `apply_imagery_prescription` and `order_imagery`
return `enablingTool` plus `reason`/`requiredCents`/`cashCents`, and
`order_imagery` preserves engine data. Probe-08 and `tests/unit/engine/imagery.test.ts`
verify both.
