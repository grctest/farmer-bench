# Mud-trafficability machine-wear farmer — findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.

## F1 — [High] `assessWorkWindow` defaults to trafficable, so a field-less read reports an open window

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/work-windows.ts:189-193`;
  `src/farmbench/tools/registry/work-windows.ts:48`.
- **Why:** `trafficable = true` is the default parameter, and `manage_work_windows` read passes
  `field?.trafficable ?? true`. An agent that reads the window without a `fieldId` gets `OK` on a saturated or
  frozen field, defeating the gate at the moment of decision.
- **Exact fix:** require a `fieldId` for a trafficability-bearing verdict, or default unknown trafficability to
  `closed` with code `TRAFFICABILITY_UNKNOWN` and `enablingTool: 'get_field_status'`.
- **Positive regression:** reading with no fieldId returns `TRAFFICABILITY_UNKNOWN`, not `OK`.
- **Negative regression:** reading with a trafficable fieldId returns `OK`.
- **Re-verified:** `src/farmbench/engine/work-windows.ts:189-193` and
  `src/farmbench/tools/registry/work-windows.ts:48` (source-verified) - the default is still
  `trafficable = true` and the read tool passes `field?.trafficable ?? true`.

## F2 — [High] Work-window gating is duplicated and the pure order builder is ungated

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts:569-670` (`createWorkOrder`);
  `src/farmbench/tools/registry-work-orders.ts:653-669`; `src/farmbench/engine/scheduler/index.ts:1636,1740`.
- **Why:** `createWorkOrder` is a pure builder with no window or trafficability check; only the tool wrapper
  and dispatch assess the window. Any caller that builds orders directly, or a stale cached `field.trafficable`,
  can queue work the soil would refuse. The documented caveat that only spray/harvest are mapped is partly
  stale: `workWindowOperationForOrder` maps every operation to spray/harvest/outdoor
  (`work-windows.ts:331-338`), but the gate still depends on the caller passing trafficability.
- **Exact fix:** make the trafficability check part of `createWorkOrder` (or a shared `assertFieldFit`
  used by every caller), reading live soil rather than only the cached boolean.
- **Positive regression:** a direct `createWorkOrder` on a frozen field throws/refuses.
- **Negative regression:** the same call on a fit field succeeds unchanged.
- **Re-verified:** `createWorkOrder` is still a pure builder (`src/farmbench/engine/scheduler/work-orders.ts:569-656`)
  and the tool wrapper is still the only gate (`src/farmbench/tools/registry-work-orders.ts:653-657`)
  (source-verified). The mapping caveat is indeed stale: `workWindowOperationForOrder` maps every
  operation to spray/harvest/outdoor (`src/farmbench/engine/work-windows.ts:331-338`).

## F3 — [Medium] Scheduler gates on the cached `field.trafficable` boolean, not live soil

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts:613,893`.
- **Why:** the boolean is refreshed by the agronomy tick (`agronomy.ts:1412-1416`), so within a tick the
  scheduler can dispatch against a value one quarter-day old; the source tick is only exposed to the observer
  (`observe.ts:3308-3309`), not used by the gate.
- **Exact fix:** at dispatch, recompute `soilTrafficabilityReason(field.soil)` (and flood state) or compare
  `trafficableSourceTick` to the current tick and re-derive when stale.
- **Positive regression:** a field that becomes saturated mid-tick is paused on the next dispatch.
- **Negative regression:** a stable field behaves identically.
- **Re-verified:** `src/farmbench/engine/scheduler/index.ts:613,893` (source-verified); the same
  cached-boolean gate also appears at `:1156`, `:1626` and `:1706`, and `trafficableSourceTick` is
  still only read by the observer (`src/farmbench/engine/observe.ts:3308-3309`).

## F4 — [Medium] The machinery Night pause only recognises the `frozen` reason

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery-system.ts:299-307`.
- **Why:** the wear pass pauses an order only when `soilTrafficabilityReason(field.soil) === 'frozen'`; a
  saturated field is left to the scheduler. If a caller forced or bypassed the scheduler, mud work proceeds to
  wear with no Night-side refusal.
- **Exact fix:** pause for any non-trafficable reason (`!== 'trafficable'`) unless `trafficOverride`, mirroring
  the scheduler.
- **Positive regression:** a saturated field pauses at Night too.
- **Negative regression:** a trafficable field proceeds.
- **Re-verified:** `src/farmbench/engine/machinery-system.ts:298-307` (source-verified) - the pause
  set is still keyed on `soilTrafficabilityReason(field.soil) === 'frozen'` only, and the emitted
  notice is `FROZEN_GROUND` (`:629-640`). Kept at Medium because it is the Night-side backstop for
  the stale cached boolean in F3.

## F5 — [Medium] The wet ceiling is rarely reached, so the mud half of the lens is mostly latent

- **Evidence class:** source-verified (documented) + committed-artifact.
- **File/symbol:** `src/farmbench/engine/soil.ts:402,410`; `lat.md/weather.md:63`.
- **Why:** the project's own design doc states that in the shipped seed profiles non-trafficable days are
  freeze-driven because the ~95% field-capacity threshold is rarely reached. A mud-specific agent therefore mostly experiences frost.
- **Exact fix:** either state this in the agent-facing work-window reasons, or calibrate heavy-rain days so the
  saturated branch is exercised (e.g. after a storm event).
- **Positive regression:** a heavy-rain seed produces at least one `saturated` day.
- **Negative regression:** dry seeds still produce none.
- **Correction (enhancement pass):** the cited design line `lat.md/weather.md:63` still says a
  "~95% field-capacity" wet threshold, but current source refuses traffic at 0.85 plant-available
  water **or** 0.75 WFPS (`src/farmbench/engine/soil.ts:402,410,466-470`). The doc figure is stale,
  so "rarely reached" is a historical doc assertion rather than something re-derivable from the
  current constants; the conclusion needs a runtime measurement (kept as Needs-runtime).

## F6 — [Low] `machineFuelBurnL` has no weather parameter

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery.ts:1458-1489`.
- **Why:** terrain uplift is a caller argument; a caller that forgets it gets no mud/frozen fuel penalty.
- **Exact fix:** accept an optional `MachineWeatherContext` and derive the uplift internally, keeping the
  positional uplift for compatibility.
- **Positive regression:** a muddy field burns more fuel through the helper alone.
- **Negative regression:** a neutral context returns the same litres.
- **Re-verified:** `src/farmbench/engine/machinery.ts:1458-1489` (source-verified) - the signature
  still takes numeric uplifts only (`calibrationUplift`, `terrainUplift`, `qualityUplift`), with no
  weather context.

## F7 — [Low] `coverFractionForField` is a new symbol unrelated to the core trafficability path

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/soil.ts:1369`.
- **Why:** the prompt lists it among the lens's new symbols, but it computes cover fraction for erosion/runoff, not
  the trafficability gate.
- **Exact fix:** align the reference inventory with `soilTrafficabilityReason`, `isTrafficable` and
  `weatherWearMultiplier`.
- **Positive regression:** the cited symbols resolve to the audited behaviour.
- **Negative regression:** none.
- **Re-verified:** `coverFractionForField` is still at `src/farmbench/engine/soil.ts:1369-1377`
  (source-verified) and still feeds runoff/erosion (`runoffForField`, `:1379`), not trafficability.

---

## New findings (enhancement pass)

## NEW-01 - [Low] Mud wear/fuel pricing ignores the WFPS ceiling the trafficability gate enforces

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery.ts:172-173,204-215,230-237`;
  `src/farmbench/engine/machinery-system.ts:181-187`; versus
  `src/farmbench/engine/soil.ts:402,410,464-474`.
- **Why:** the trafficability gate refuses a field when plant-available water >= 0.85 **or** WFPS
  >= 0.75, but `weatherWearMultiplier` / `terrainFuelUplift` classify mud using only the
  plant-available-water fraction (`waterMm / fieldCapacityMm >= 0.85`). A field that is
  untrafficable because of the WFPS ceiling but below 0.85 PAW is therefore worked at the dry
  multipliers (1.0 wear, 0 uplift; 1.5x/0.10 with a forced override) even though the soil gate
  calls it saturated. `MachineWeatherContext` already carries `trafficabilityReason`
  (`machinery-system.ts:193-195`) but neither multiplier reads it.
- **Exact fix:** treat the field as muddy when `context.trafficabilityReason === 'saturated'` (or
  share one `soilIsMuddy(soil)` predicate between `soil.ts` and `machinery.ts`) instead of
  re-deriving a PAW-only test.
- **Positive regression:** a WFPS-saturated, PAW-below-0.85 field receives the 2.5x mud wear and
  0.15 fuel uplift.
- **Negative regression:** a dry field keeps 1.0 wear and 0 uplift.

---

## Enhancement pass summary

- F1: **Confirmed** - `work-windows.ts:189-193`; `tools/registry/work-windows.ts:48`.
- F2: **Confirmed** - pure builder `work-orders.ts:569-656`; wrapper gate
  `registry-work-orders.ts:653-657`; mapping `work-windows.ts:331-338`.
- F3: **Confirmed** - `scheduler/index.ts:613,893` (also `:1156,:1626,:1706`).
- F4: **Confirmed** - `machinery-system.ts:298-307,629-640`.
- F5: **Corrected / Needs-runtime** - design doc's ~95% threshold is stale vs `soil.ts:402,410`.
- F6: **Confirmed** - `machinery.ts:1458-1489`.
- F7: **Confirmed** - `soil.ts:1369-1377`.
- NEW-01: **New** - Low; mud wear/fuel ignores the WFPS branch.
- Counts: confirmed 6, corrected 1, invalidated 0, new 1. Verdict unchanged: Partially functional.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F1 | High | OPEN | `src/farmbench/engine/work-windows.ts:189-193` still defaults `trafficable = true`; `src/farmbench/tools/registry/work-windows.ts:48` still passes `field?.trafficable ?? true`. No register fix. |
| F2 | High | OPEN | `createWorkOrder` is still a pure builder (`src/farmbench/engine/scheduler/work-orders.ts:569-656`); the wrapper gate (`src/farmbench/tools/registry-work-orders.ts:653-657`) is still the only order-creation check. |
| F3 | Medium | OPEN | `src/farmbench/engine/scheduler/index.ts:613,893` still gate on cached `field.trafficable`; `trafficableSourceTick` still observer-only. Overlaps `wet-traffic-compaction#WTC-03` (order gate) and `seam-ordering#SEO-H1` (tick ordering) but is the distinct dispatch site. |
| F4 | Medium | OPEN | `src/farmbench/engine/machinery-system.ts:302-307` still pauses only when the soil reason is `'frozen'`; saturated ground relies on the scheduler. |
| F5 | Medium | NEEDS-RUNTIME | Saturated-day share for seed 42 requires a run. The stale doc figure is real: `lat.md/weather.md:63` says ~95% field capacity while `src/farmbench/engine/soil.ts:402,410,466-470` refuses at 0.85 PAW or 0.75 WFPS. |
| F6 | Low | OPEN | `machineFuelBurnL` still takes numeric uplifts only (`src/farmbench/engine/machinery.ts:1472-1493`), no weather context. |
| F7 | Low | OPEN | `coverFractionForField` (`src/farmbench/engine/soil.ts:1369-1377`) still feeds runoff/erosion (`runoffForField:1379`), not trafficability; the prompt inventory still lists it (`prompts/environmental-prompts/47-mud-trafficability-machine-wear-farmer.md:54`). |
| NEW-01 | Low | OPEN | `weatherWearMultiplier`/`terrainFuelUplift` still classify mud from PAW only (`src/farmbench/engine/machinery.ts:187,218-221,244-247`) although `MachineWeatherContext.trafficabilityReason` is populated (`machinery-system.ts:193-195`); the gate also refuses at WFPS >= 0.75 (`soil.ts:410,466-470`). |
<!-- closure-pass:end -->
