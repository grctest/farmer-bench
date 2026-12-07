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

## F5 — [Medium] The wet ceiling is rarely reached, so the mud half of the lens is mostly latent

- **Evidence class:** source-verified (documented) + committed-artifact.
- **File/symbol:** `src/farmbench/engine/soil.ts:402,410`; `lat.md/weather.md:63`.
- **Why:** the project's own design doc states that in the shipped seed profiles non-trafficable days are
  freeze-driven because the ~95% field-capacity threshold is rarely reached. A mud-specific agent therefore mostly experiences frost.
- **Exact fix:** either state this in the agent-facing work-window reasons, or calibrate heavy-rain days so the
  saturated branch is exercised (e.g. after a storm event).
- **Positive regression:** a heavy-rain seed produces at least one `saturated` day.
- **Negative regression:** dry seeds still produce none.

## F6 — [Low] `machineFuelBurnL` has no weather parameter

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery.ts:1458-1489`.
- **Why:** terrain uplift is a caller argument; a caller that forgets it gets no mud/frozen fuel penalty.
- **Exact fix:** accept an optional `MachineWeatherContext` and derive the uplift internally, keeping the
  positional uplift for compatibility.
- **Positive regression:** a muddy field burns more fuel through the helper alone.
- **Negative regression:** a neutral context returns the same litres.

## F7 — [Low] `coverFractionForField` is a new symbol unrelated to the core trafficability path

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/soil.ts:1369`.
- **Why:** the prompt lists it among the lens's new symbols, but it computes cover fraction for erosion/runoff, not
  the trafficability gate.
- **Exact fix:** align the reference inventory with `soilTrafficabilityReason`, `isTrafficable` and
  `weatherWearMultiplier`.
- **Positive regression:** the cited symbols resolve to the audited behaviour.
- **Negative regression:** none.
