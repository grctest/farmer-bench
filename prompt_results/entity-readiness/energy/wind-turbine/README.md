# Audit index — Wind turbine site (`wind`) (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: Retire path releases the payable once and clears site records; settlement multiplier persisted and invariant-bounded. Economic result: Economic viability not established; published regime multipliers reach settlement only indirectly.

**Core gap:** WI-02 remains Medium; applied multiplier absent from status.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`.

Verdict after renewal: **Partially functional**. Core-gap summary: WI-02 remains Medium; applied multiplier absent from status.

## Stages

- [Stage 1 — Identity and economics — Wind turbine](stage-01-identity-economics.md)
- [Stage 2 — Field conversion and structure — Wind turbine](stage-02-field-conversion-structure.md)
- [Stage 3 — Generation physics (wind) — Wind turbine](stage-03-generation-physics.md)
- [Stage 4 — Weather dependence — Wind turbine](stage-04-weather-dependence.md)
- [Stage 5 — Contract settlement — Wind turbine](stage-05-contract-settlement.md)
- [Stage 6 — Export meter and power — Wind turbine](stage-06-export-meter-power.md)
- [Stage 7 — NAV, decommission and resale — Wind turbine](stage-07-nav-decommission-resale.md)
- [Stage 8 — Observation and alerts — Wind turbine](stage-08-observation-alerts.md)
- [Stage 9 — Failure modes and recovery — Wind turbine](stage-09-failure-modes-recovery.md)
- [Stage 10 — Profit, invariants and repeatability — Wind turbine](stage-10-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
