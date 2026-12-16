# weed-tool ladder and resistance - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and state
All gates pass. Per-field `sprayResistance` is bounded 0..1 by
`src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` and exposed
through scouting/field status.

## Stage 2 - Dynamics and live callers
All gates pass. `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`
is consumed by `src/farmbench/engine/agronomy.ts#fieldMoaResistance` and
`src/farmbench/engine/spatial-nutrients-spray-health.ts`, and persists a same-mode
penalty.

## Stage 3 - Advisory separation
Gates: E/R/X/F/O/S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Multi-season projection is published | `src/farmbench/engine/pests.ts#projectResistanceTrajectory` | source-verified |
| No production caller | caller search under `src/farmbench` | source-verified |

Finding WR-01 (Medium): the published multi-season resistance projection never
reaches settlement or observation through a production caller; only
current-season resistance (`fieldMoaResistance`) settles. Fix: wire the projection
into the resistance alert/readout, or label it test-only.

## Stage 4 - Control decision and economics
All gates pass. `weedToolDecision`/`WEED_TOOL_ECONOMICS` choose and charge the
published tool cost.

## Stage 5 - Cross-season persistence
All gates pass. Resistance persists on the field across seasons; the same-mode
streak resets at the year boundary by design.

## Stage 6 - Observation and alerts
All gates pass. `tools/registry/field-work-resistance.ts` publishes the resistance
decision and `RESISTANCE_LIMIT`; scouting shows visible resistance.

## Stage 7 - Failure modes and recovery
All gates pass. A resistant pass is refused or penalised; mechanical passes reduce
pressure; no state minting.

## Stage 8 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed resistance run executed.
