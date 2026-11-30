# Audit index — Solar array (`solar`) (renewed 2026-11-30)

**Overall verdict: Fully functional.** Technical support: Energy catalog, meter profiles, site cap and conversion/settlement/export tools exposed once; decommission discharge seam live. Economic result: Economic viability not established; no runtime provider run.

**Core gap:** SO-02/SO-03 are Low documentation/symbol-path drift only.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`.

Verdict after renewal: **Fully functional**. Core-gap summary: SO-02/SO-03 are Low documentation/symbol-path drift only.

## Stages

- [Stage 1 — Identity and economics — Solar array](stage-01-identity-economics.md)
- [Stage 2 — Field conversion and structure — Solar array](stage-02-field-conversion-structure.md)
- [Stage 3 — Generation physics — Solar array](stage-03-generation-physics.md)
- [Stage 4 — Weather dependence — Solar array](stage-04-weather-dependence.md)
- [Stage 5 — Contract settlement — Solar array](stage-05-contract-settlement.md)
- [Stage 6 — Export meter and power — Solar array](stage-06-export-meter-power.md)
- [Stage 7 — NAV, decommission and resale — Solar array](stage-07-nav-decommission-resale.md)
- [Stage 8 — Observation and alerts — Solar array](stage-08-observation-alerts.md)
- [Stage 9 — Failure modes and recovery — Solar array](stage-09-failure-modes-recovery.md)
- [Stage 10 — Profit, invariants and repeatability — Solar array](stage-10-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
