# Stage 6 — Interaction with the enterprise it serves

**Stage verdict:** Partial (registration seam)
**Findings:** F-G1
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Power bridge exists | `power-system.ts#generatorInfrastructureFactor 112-123` | source-verified |
| Usable/powerAvailable | `power-system.ts#generatorUsable 124-141 / #powerAvailable 155-164` | source-verified |
| Fuel burn 0.05 | `power-system.ts#advancePowerNight 232-281` | source-verified |
| installGenerator caller | `automation-assets.ts 213 (automation purchase only)` | source-verified |

## Complete trace

- **Exposed:** `get_power_status`, `refuel_generator`
- **Reachable:** failed/low-condition generator derates `generatorUsable`
- **Executed:** bridge live from registered asset condition
- **Effective:** `powerAvailable` false when failed; fuel burns 0.05 L/kW-night
- **Observable:** `GENERATOR_LOW_RESERVE` mapped to `refuel_generator`
- **Settled:** no NAV bucket producer for power continuity
- **Repeatable:** repair restores factor to 1

## Fix / next step

Registering the asset must also create/bind the power record; do not credit `extendedSystems.power.availabilityFactor`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`. `power-system.ts#GENERATOR_REGISTRATION_KW / #GENERATOR_REGISTRATION_FUEL_L`, `installGenerator`, `generatorInfrastructureFactor` and `advancePowerNight` consume the registered capacity and fuel. No dispatcher probe, live provider, `bun test` or full suite was run.
