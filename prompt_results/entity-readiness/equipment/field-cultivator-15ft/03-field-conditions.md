# 3. Best and worst field conditions

## Scope

Best cultivation is into a field at workable moisture with a level surface and
manageable residue; the worst is a waterlogged, crusted or frozen field where
a pass smears soil or is impossible. Verify `machineGrounded`/
`GROUNDED_CONDITION` and trafficability gates refuse a wet or frozen `till`
order, that `weatherWearMultiplier` mud ×2.5, frozen ×1.6 and forced ×1.5
apply when work is forced, and that the agent sees moisture and trafficability
before committing so the 4.6 m pass is a real window decision rather than a
catalog number.

## Verdict

**Fully functional** — every condition gate is live, the agent can read the
gates before committing, and forced work pays the documented wear uplift.

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Gated machine condition | `get_machinery_status` | any phase | `machineGrounded(machine)` ⇔ condition < `GROUNDED_CONDITION` (40); `activate_work_order` and `machineCapabilityVerdict` refuse with `MACHINE_OUT_OF_SERVICE` + `reason: 'grounded_until_serviced'` | refusal leaves state unchanged; `get_machinery_status` reports `grounded: true` | `enablingTool: 'repair_machine'` | none | `src/farmbench/engine/machinery.ts:640`, `:767-770`; `src/farmbench/engine/scheduler/machine-capability.ts:196-207` | `source-verified` |
| Day-time trafficability | `manage_work_windows`, `get_field_status`, `get_weather_forecast` | phase `*` for readout, `M/A/E` for compare | `agronomy.ts` recomputes `field.trafficable = !floodActive && (isTrafficable(soil) || drainage reopen || override)`; `isTrafficable` requires `availableWaterFraction < 0.85` and `wfps < 0.75` and non-frozen soil | scheduler pauses a non-trafficable order before advancing (`WORK_ORDER_PAUSED`, reason `field not trafficable`) — no productive hours, no fuel, no wear | `get_field_status` publishes moisture (waterMm), saturation, wfps, soil temperature, trafficable and the 0.85/0.75 thresholds; `buildObservation` exposes them | none while paused | `src/farmbench/engine/soil.ts:404-471`, `:684-690`; `src/farmbench/engine/agronomy.ts:1490-1512`; `src/farmbench/engine/scheduler/index.ts:978-1010`; `src/farmbench/engine/observe-views.ts:5520-5545` | `source-verified` |
| Frozen ground | same | same | `soilTrafficabilityReason(soil) === 'frozen'` pauses the till order at Night (`frozen_ground`) and excludes it from the wear/burn loop, even if the tractor starts | order status `paused`; no double-till on the same tick | order pause notice names `frozen_ground`; `get_field_status` shows `soil.temperatureC` vs `FROZEN_WORK_TEMPERATURE_C` (2 °C) | no fuel/wear debit for the frozen tick | `src/farmbench/engine/machinery-system.ts:285-330`, `:584-598`; `src/farmbench/engine/machinery.ts:148`, `:1747` | `source-verified` |
| Forced work | `start_work_order {trafficOverride:true}` / effect `trafficOverride` | domain `scheduler`, phase `M/A/E` | `trafficOverrideFor(order)` admits an explicitly forced pass on an untrafficable field | `effectData.trafficOverride = true` persisted on the order | the notice/rejection path discloses the override option | fuel + wear uplift charged in the same tick | `src/farmbench/engine/scheduler/index.ts:594-614`; `src/farmbench/engine/scheduler/index.ts:986-994` | `source-verified` |
| Weather wear multipliers | n/a (engine) | — | `weatherWearMultiplier(weather)` returns mud 2.5, frozen 1.6, forced 1.5; `applyMachineWear` uses `min(5, hours × wearFactor × 0.1 × multiplier)` | condition write routed through `withRecomputedResale` so NAV follows condition | `get_machinery_status` exposes `appliedWearMultiplier` when freezing | `resaleValueCents` recomputed on every wear write | `src/farmbench/engine/machinery.ts:154-176`, `:252-286` | `source-verified` |
| Agent-visible window | `manage_work_windows` | `M/A/E` | window assessment returns `outdoor` closed with code `TRAFFICABILITY` when not trafficable; `enablingTool: 'install_tile'` or `'manage_work_windows'` | no mutation | returns `status`, `reasons`, `enablingTool` for the week | none | `src/farmbench/engine/work-windows.ts:190-300` | `source-verified` |

## Trace

1. **Before committing**, the agent calls `get_field_status` (moisture,
   saturation, wfps, soil temperature, `trafficable`, thresholds) and
   `get_weather_forecast`, then `manage_work_windows` to see whether the
   outdoor window is open. All three are read-only.
2. **Wet field**: `isTrafficable(soil)` is false when
   `availableWaterFraction >= 0.85` or wfps `>= 0.75`. `agronomy.ts` recomputes
   `field.trafficable` each day. The scheduler pauses the active `till` order
   before advancing, so no hours/fuel/wear post and no soil state changes.
   `manage_work_windows` returns `outdoor.status: 'closed'`,
   `reasons: ['trafficability']`.
3. **Frozen field**: `soilTrafficabilityReason` returns `'frozen'` (soil
   temperature below 2 °C). The machinery Night pass adds the order to
   `frozenPaused` and pauses it with reason `frozen_ground`. The order does
   not accrue wear or burn on that tick.
4. **Forcing**: an explicit `trafficOverride` (or `trafficOverride: true` on
   the till effect) lets the work proceed, and the engine prices the decision:
   mud ×2.5 / frozen ×1.6 / forced ×1.5 on wear and the forced fuel uplift.
   Wet passes also charge the `compactionAfterPass` wet base and uplift in
   `applyFieldOperationCompletion`, so smearing is a real soil cost.
5. **Worn implement**: at condition < 40 (`GROUNDED_CONDITION`) the cultivator
   is grounded and cannot be bound until repaired.

## Gaps

None for this stage. (FC-01 touches the calibration fuel uplift, not the
weather multipliers.)

## Evidence classes

- `source-verified`: soil trafficability, agronomy refresh, scheduler pause,
  frozen pause, weatherWearMultiplier, compaction-after-pass, work-window
  projection.
- `committed-artifact`: the weather-context assertions FC-13 and wear
  assertions in the entity test.
- `runtime-probed`: none.

