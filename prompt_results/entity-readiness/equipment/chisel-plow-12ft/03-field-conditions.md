# Stage 3 — Best and worst field conditions

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Soil trafficability | `soilTrafficabilityReason` / `isTrafficable` (`engine/soil.ts:466-478`, `:697`) | `frozen` when `temperatureC < 2`; `saturated` when available-water fraction or WFPS crosses the trafficability thresholds | source-verified |
| Order-creation gate | `workWindowGateForOrder` + `isTrafficable(field.soil) \|\| trafficOverride` (`tools/registry-work-orders.ts:1100-1113`) | untrafficable field is refused at creation with a work-window code and enabling tool | source-verified |
| Runtime pause | scheduler loop (`engine/scheduler/index.ts:979-1005`) | a field that becomes untrafficable pauses the order (`weather`) without charging fuel | source-verified |
| Wet/frozen schedule pause | `machinery-system.ts` run loop (frozen-field pause unless `trafficOverride`) | frozen fields pause orders in the Night/phase loop | source-verified |
| Weather wear | `weatherWearMultiplier` (`engine/machinery.ts:166`) | mud ×2.5, frozen ×1.6, forced ×1.5 | source-verified |
| Weather fuel | `terrainFuelUplift` (`engine/machinery.ts:187`) | mud +0.15, frozen +0.05, forced +0.10 | source-verified |
| Forced-work persistence | order `trafficOverride`, machine `mudWorkHours` / `weatherWearDeltaPct` | override is persisted on the order; the extra wear is recorded on the machine | source-verified |
| Observation disclosure | `buildObservation` → `fieldDecisionProjection` (`engine/observe-alerts.ts`) | publishes `trafficable`, `trafficabilityReason`, WFPS, compaction, residue and weather outlook; `TILLAGE_SYSTEM_CONFLICT` alert maps to an enabling tool | source-verified |

## End-to-end trace

1. **Exposed** — `start_work_order` accepts a field and optional `trafficOverride`;
   `get_soil_report` and the field decision projection expose the soil state.
   `advance_one_day` (or waiting for the tick) is the work-window recovery.
2. **Reachable** — the opening field is trafficable in the default scenario.
   When it is saturated (WFPS above threshold) or frozen (<2 °C), the model knows
   before committing: the field projection exposes `trafficabilityReason`, and
   `start_work_order` rejects with the window code.
3. **Executed** — `createOperationWorkOrder` checks the window at creation; if
   the caller forces work (`trafficOverride: true`), the order is accepted and
   the effect data carries `trafficOverride`. Once an order is running, the
   scheduler re-checks `field.trafficable` every tick and pauses it if the field
   becomes untrafficable.
4. **Effective** — `weatherWearMultiplier` and `terrainFuelUplift` read the
   field's soil moisture/temperature through `machineWeatherContext`. A planned
   pass on wet ground multiplies planner wear by 2.5 and burns 15 % more fuel;
   frozen ground multiplies wear by 1.6 and burns 5 % more. A forced pass adds
   ×1.5 wear and +10 % fuel. The saturated-field branch in `compactionAfterPass`
   adds a wet base to compaction that partially offsets the pass's relief.
5. **Observable** — the field projection and alerts disclose the condition; the
   pause reason says `field not trafficable; advance_one_day then
   resume_work_order`; `mudWorkHours` and `weatherWearDeltaPct` persist the
   weather cost for later reads.
6. **Settled** — a paused order drains no fuel (`postWorkOrderCosts` is only
   called for progressed hours) and no wear hours are accrued on the paused
   tick. The state mutation is persisted and invariants check finite/non-negative
   values.
7. **Repeatable** — the same gate runs every tick and every year; a second
   wet/frozen cycle reuses the same predicates without a per-year latch.

## Notes and gaps

- A non-trafficable field is refused at creation rather than "queued" in the
  exact wording of the prompt; the queued/pause path exists for a field that
  becomes untrafficable after the order is accepted. Both paths consume no fuel
  for the skipped time.
- The 3.7 m width does not interact with the trafficability gate (the gate is
  purely soil state); the implement cannot bridge an untrafficable field.
