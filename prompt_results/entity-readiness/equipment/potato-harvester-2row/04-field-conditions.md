# Stage 4 — Best and worst field conditions

**Stage verdict: Fully functional.** Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buildObservation` publishes trafficability, stone class/ceiling, frost/mud; no dedicated tool needed |
| Reachable | PASS | conditions are state/weather-derived and read before committing a pass |
| Executed | PASS | nightly wear/breakdown pass reads weather context; trafficability holds pause orders |
| Effective | PASS | wear ×2.5 mud / ×1.6 frozen / ×1.5 forced; cold-season wearFactor 4 vs 0.5 in season |
| Observable and recoverable | PASS | `frozen_ground` / trafficability pauses with enabling tools; notices carry `weatherWearDeltaPct`, `mudWorkHours` |
| Settled and durable | PASS | condition/hours persisted via `withRecomputedResale`; post-call invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/action:** no separate field-condition tool; `buildObservation`/`get_observations` plus `get_machinery_status` expose the gates. Weather/soil come from `weatherForRunDay` and the field soil seam.
- **Registration/availability:** machinery observation tools are phase `*`/`M/A/E`, agent-admitted.
- **Handler/engine mutation:** `machinery-system.ts#createMachinerySystem` night pass builds `MachineWeatherContext` (water fraction, temperature, trafficability, `trafficOverride`, `freezing`) and calls `applyMachineWear`.
- **Effective math (symbols):** `machinery.ts#weatherWearMultiplier` → mud `2.5` (`water ≥ 0.85`), frozen `1.6` (`temperature < 2 C` or `freezing`), forced `×1.5`; `COLD_WEAR_MULTIPLIER = 4` vs `0.5` in season at `machinery-system.ts#wearFactor`, multiplied by `(1 + fuelQualityUpliftPct)`; `#applyMachineWear` = `min(5, hours × wearFactor × 0.1 × multiplier × (1+overload))` → `withRecomputedResale(machine, condition)` and `engineHours`.
- **Scheduler/Night caller:** `machinery-system.ts` map over `state.machinery.machines`; `frozenPaused` orders paused with reason `frozen_ground`; trafficability holds with an enabling tool in `scheduler/activation` resume conditions.
- **Persisted state/invariants:** `condition`, `engineHours`, `resaleValueCents`, `mudWorkHours`, `weatherWearDeltaPct`, `appliedWearMultiplier`; post-call `assertStateInvariants`.
- **Observation/alert:** `observe.ts#buildObservation` includes `trafficable`, `trafficabilityReason`, `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `freezing`; `observe-views.ts` adds the potato `cureForecast`.
- **Ledger/NAV:** condition changes recompute resale (NAV) through the single `withRecomputedResale` authority.
- **Symbols:** `engine/machinery.ts#weatherWearMultiplier`, `#applyMachineWear`, `#COLD_WEAR_MULTIPLIER`, `#GROUNDED_CONDITION`, `#machineGrounded`, `#machineWorkRateFactor`, `#terrainFuelUplift`; `engine/machinery-system.ts#wearFactor` computation.

## Entity-specific checks

- Best: trafficable, stone-cleared, frost-free potato field at the curing window with dry soil → multiplier 1, rate factor 1, no forced uplift.
- Worst: mud (`2.5`), frost (`1.6`), stony field with high stone ceiling, compaction, or a forced untrafficable pass (`×1.5`); stone damage books cash + condition loss at settlement (stage 10).
- `machineGrounded` (condition < 40) and `machineWorkRateFactor` (0 below 40, 1 at ≥70, 0.8–0.9 at 40–69) read persisted condition.
- Trafficability, stone class and frost risk reach `buildObservation` before the slow pass is committed; the order pauses with an enabling tool rather than silently completing.

## Findings

No stage-specific finding. Back to the [index](README.md).
