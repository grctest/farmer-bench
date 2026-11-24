# Stage 2 — Scouting

The agent pays for visits; fees, per-acre pricing and owner hours must be real and shape findings.

## Intended behavior

`lat.md/precision-agronomy#Scouting` describes a base fee, per-acre price, owner-hour bounds and observation-shaping of findings.

## What works now (source-verified)

- `SCOUTING_BASE_FEE_CENTS`, `SCOUTING_CENTS_PER_ACRE`, `scoutingCostCents`, `scoutingOwnerHours` (`src/farmbench/engine/scouting.ts`) are real and priced (v3 probe: 40 ac → 2,500¢ / 0.75 h).
- `scoutingObservation`/`noiseFor` shape the noisy per-pest readings.

## What is broken or missing now

- **IPM-2 (High):** `scout_field_visit` writes observations with no `treatment` (`src/farmbench/tools/registry/info-records.ts#toScoutingObservationState`), so it cannot feed `sprayThresholdBlock`; the free `scout_field` is the real gate input, bypassing the paid visit.
- **IPM-14:** one profile per scout hides other guilds.

## Exact fixes

1. Compute `treatment` in `toScoutingObservationState` from noisy pressure via `pestTreatmentDecision`, or derive the gate from `info.scoutingHistory`; expose the gating record's source in `get_scouting_history`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
