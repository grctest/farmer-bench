# herbicide carryover - FarmBench individual-entity readiness audit

Entity: herbicide carryover (soil residue). Prompt:
`prompts/plan-prompt/weed-02-herbicide-carryover.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: `decayHerbicideCarryover` uses
  `daily = min(0.5, 0.02 + organicMatterPct x 0.006)` and `current x (1-daily)^days`,
  runs on the Night path, and the residue gates planting through
  `carryoverPlantBackMet` (`PLANT_BACK_RESIDUE`, with `requiredDays` from
  `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT`).
- Economic viability: **not established**; only the planting gate consumes it.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity and state | fully functional |
| 2 | Dynamics and live callers | fully functional |
| 3 | Advisory separation | fully functional |
| 4 | Control decision and economics | fully functional |
| 5 | Cross-season persistence | fully functional |
| 6 | Observation and alerts | fully functional |
| 7 | Failure modes and recovery | fully functional |
| 8 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/soil.ts#decayHerbicideCarryover`.
- `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet`,
  `#carryoverPlantBackDays`, `#CARRYOVER_PLANT_BACK_DAYS_PER_UNIT`, live at
  `src/farmbench/tools/registry/field-work.ts`.
