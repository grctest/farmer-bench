# Tile drainage system (`DEFAULT_TILE_SYSTEM`) — audit

Prompt: `prompts/plan-prompt/water-06-tile-drainage-system.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — validated install at catalog cost, drainage coefficient, waterlogging/trafficability relief, decay, blowout/blocked-outlet derates, 8% repair and Night effects are live; installed tile capital is absent from NAV, inspection state has no reader, maintenance has no cash guard, and design args are ignored. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon. No probe; runtime **not re-probed**.

## Documents

[stage-1-identity-and-field-state.md](stage-1-identity-and-field-state.md) · [stage-2-installation-and-validation.md](stage-2-installation-and-validation.md) · [stage-3-drainage-feasibility.md](stage-3-drainage-feasibility.md) · [stage-4-waterlogging-trafficability.md](stage-4-waterlogging-trafficability.md) · [stage-5-condition-maintenance-decay.md](stage-5-condition-maintenance-decay.md) · [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md) · [stage-7-blowout-repair-waterway.md](stage-7-blowout-repair-waterway.md) · [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md) · [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Anchors

`src/farmbench/engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM` · `#validateTileSystem` · `#installTile` · `#dailyTileDrainageMm` · `#effectiveDrainageCoefficientMmPerDay` · `#drainedWaterloggingFactor` · `#drainageTrafficabilityGain` · `#decayTileCondition` · `#tileBlowoutProbability` · `#applyTileBlowout` · `#repairTileBlowout` · `#drainageNightEffects` · `#tileAnnualMaintenanceCents` · `src/farmbench/tools/registry/field-work.ts#install_tile` · `src/farmbench/tools/registry/infrastructure.ts#repair_tile` · `src/farmbench/engine/scoring.ts#computeNav`.
