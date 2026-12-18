# Tile drainage system (`DEFAULT_TILE_SYSTEM`) — audit

Prompt: `prompts/plan-prompt/water-06-tile-drainage-system.md`. Re-audited against the current working tree on 2026-12-18. The prior report in this folder is treated as a **historical lead only**; every current claim below is re-derived from current source.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — install/validation, live soil-water drainage, waterlogging and trafficability relief, condition decay, seeded storm blowout, blocked-outlet derate, 8% repair, Night effects and setback settlement are all live. Gaps: tile capital is absent from NAV, annual maintenance has no cash guard, inspection state has no reader, design arguments are inert, and one enabling-tool hint is wrong. |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe was run; source arithmetic can prove mechanics, not a profitable season. |

## Persona record

Seed `1`, default ruleset, `standard` opening scenario, 365-day horizon (second season considered for persistence only). This is the adopted audit persona, **not** a runtime probe. No dispatcher/harness run was performed; runtime behavior is **not re-probed**.

## Documents

[stage-1-identity-and-field-state.md](stage-1-identity-and-field-state.md) · [stage-2-installation-and-validation.md](stage-2-installation-and-validation.md) · [stage-3-drainage-feasibility.md](stage-3-drainage-feasibility.md) · [stage-4-waterlogging-trafficability.md](stage-4-waterlogging-trafficability.md) · [stage-5-condition-maintenance-decay.md](stage-5-condition-maintenance-decay.md) · [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md) · [stage-7-blowout-repair-waterway.md](stage-7-blowout-repair-waterway.md) · [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md) · [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Anchors

`src/farmbench/engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM` · `#validateTileSystem` · `#installTile` · `#tileDrainageForSoilWater` · `#effectiveDrainageCoefficientMmPerDay` · `#drainedWaterloggingFactor` · `#drainageTrafficabilityGain` · `#tileReopensField` · `#decayTileCondition` · `#tileBlowoutProbability` · `#stormTileBlowoutProbability` · `#applyTileBlowout` · `#repairTileBlowout` · `#waterwayConveyanceShare` · `#waterwaySedimentLossForField` · `#drainageNightEffects` · `#tileAnnualMaintenanceCents` · `#waterwayAnnualMaintenanceCents` · `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField#settleFieldWeatherAndSoil` · `src/farmbench/engine/automation.ts#advanceDrainageNight` · `src/farmbench/engine/scheduler/index.ts#runScheduler` · `src/farmbench/tools/registry/field-work.ts#install_tile` · `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status#repair_tile` · `src/farmbench/engine/water-rights.ts#fieldWaterSetbackCheck#fieldWaterBudgetView#applyIrrigateCompletion` · `src/farmbench/engine/scoring.ts#computeNav`.

## Resolved since prior audit (verified in current source)

- **Blowout risk is field-derived, not a hardcoded status slope.** `agronomy-field-weather.ts#blowoutProbabilityForField` passes `slopePctForField(field)` (and `coverFractionForField` via the managed-field settlement) into `tileBlowoutProbability`/`stormTileBlowoutProbability`; `infrastructure.ts#get_drainage_status` does the same. Confirmed source-verified.
- **Setback distances are feature-derived.** `water-rights.ts#fieldSetbackDistancesFromFeatures` / `#withFieldSetbacks` supply the distances consumed by `#fieldWaterSetbackCheck` at settlement and by `field-work-irrigation-gates.ts#assertIrrigationOrderGates` at order time. Confirmed source-verified.
- **Drainage decay, maintenance, ponding and trafficability are written at Night.** `automation.ts#advanceDrainageNight` calls `#drainageNightEffects` and is reached from `runNightAutomations` ← `scheduler/index.ts#runScheduler` ← the `scheduler` tick system; flood trafficability uses `calibrated-weather.ts#majorFloodTrafficabilityDays` via `#majorFloodDurationTicks` ← `events.ts#armCatalogEvent`. Confirmed source-verified.
- **`applyWinteriseCompletion` has live callers** (`tools/registry-work-orders.ts`, `crop-completion.ts`), refuting the doc's "integration-owned" drift note. Confirmed source-verified.
- **Still open:** TD-01, TD-02, TD-03, TD-04, TD-05 (historical IDs) plus one newly source-verified TD-06. No runtime probe was performed, so no new runtime evidence is claimed.
