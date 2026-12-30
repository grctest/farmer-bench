# Stage 3 — Best and worst field conditions

**Stage verdict: Fully functional** — trafficability, moisture and compaction
are persisted, exposed to the agent, and gate a `till` order; forcing a pass
raises wear and fuel.

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Trafficability rule | `engine/soil.ts#soilTrafficabilityReason` | `frozen` below 2 °C, `saturated` at the available-water/WFPS thresholds, else `trafficable` | source-verified |
| Boolean and persistence | `engine/agronomy.ts` (agronomy tick) | writes `field.trafficable` every tick from `isTrafficable` (plus tile reopen) and flood state | source-verified |
| Order gate | `tools/registry-work-orders.ts` `workWindowGateForOrder` | `TRAFFICABILITY` (with `enablingTool: install_tile` or `manage_work_windows`) when the field is not trafficable and no override; `LIGHTNING_WINDOW` / `SMOKE_RESTRICTED` likewise | source-verified |
| Scheduler gate | `engine/scheduler/index.ts` | pauses a non-trafficable order with reason "field not trafficable" and `advance_one_day` hint | source-verified |
| Wet/frozen refusal at wear time | `engine/machinery-system.ts#createMachinerySystem` | `frozenPaused` pauses an order that freezes mid-job (unless `trafficOverride`) | source-verified |
| Wear multipliers | `engine/machinery.ts#weatherWearMultiplier` | mud (waterFraction ≥ 0.85) ×2.5, frozen (<2 °C) ×1.6, forced ×1.5, multiplicative base | source-verified |
| Fuel uplift | `engine/machinery.ts#terrainFuelUplift` | mud +15 %, frozen +5 %, forced +10 % | source-verified |
| Observation | `engine/observe-views.ts` field projection | publishes `trafficable`, `soilWaterMm`, `fieldCapacityMm` ratio, `compaction`, `compactionProjection`, `deepCompaction`, `rootingDepthCm` | source-verified |
| Override | `tools/registry-work-orders.ts` (`trafficOverride`) | a caller-supplied `trafficOverride: true` is persisted on the order/effect and lets the pass proceed at the forced multipliers | source-verified |

## End-to-end trace

1. **Exposed** — the field read exposes `trafficable`, moisture and compaction
   before the agent commits; `start_work_order` accepts `trafficOverride`.
2. **Reachable** — the agent reads `get_field_status`/observation, chooses a
   dry trafficable window, and either waits or forces the pass.
3. **Executed** — `workWindowGateForOrder` checks the cached work window and
   the field's trafficability; the machinery tick re-checks frozen soil after
   the pass.
4. **Effective** — a wet/frozen field refuses the order with `TRAFFICABILITY`;
   a forced pass accrues `weatherWearMultiplier` up to 2.5 × 1.5 and
   `terrainFuelUplift` up to 0.25 extra burn, and `applyMachineWear` records
   `mudWorkHours`/`weatherWearDeltaPct`.
5. **Observable** — the `TRAFFICABILITY` code, day and enabling tool are in
   the tool result and observation; the forced flag is visible in the order.
6. **Settled** — the pass writes the field soil state and the machine's
   condition/hours; the ledger prices the extra fuel where a tankless machine
   is charged directly.
7. **Repeatable** — after `advance_one_day` the order resumes when the field
   becomes trafficable; the second pass sees the new soil state.

## Notes

- Best conditions for the subsoiler (dry, trafficable, compacted layer within
  shank reach) are represented by `field.trafficable === true` and
  `field.deepCompaction > 0`/`compaction`. Worst (wet, smeary, frozen) is
  refused unless overridden; there is no smearing-credit model beyond the
  `compactionUplift` wet-pass penalty and the wear/fuel multipliers.
- No separate "compaction depth" field exists; see SUB-05.
