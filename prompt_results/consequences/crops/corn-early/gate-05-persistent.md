# Gate 5 — Persistent

**Verdict: Partial** (source-verified; no runtime probe). The standing hybrid, failed-stand state, soil compaction, weed seedbank, pathogen pressure, lot grade/moisture and receivables survive tick/phase/year rollover. One persistence route is missing: unharvested `corn_early` does not write a carry-over history marker at the year boundary.

Run identity: seed 1 (repeat seeds 2/3), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary); `realism_v1` for frost-pocket. Evidence: source-verified (no runtime probe).

## What survives (source-verified)

| State | Persistence mechanics | Exact symbol / caller |
|---|---|---|
| Failed stand | `cropStand.stage: 'failed'` stored on `field`; no reset in `rollover` (clock only advances `yearIndex`) | `crop-kill-gates.ts#evaluateCropKillGates`, `clock.ts#advancePhase` |
| Standing mature stand | `cropStand` persists into next year; `writeCarryOverFieldMarker` called at `day === 365 && phase === 'night'` but is a no-op for unmarked crops | `phenology.ts#advanceCropStandTick`, `crop-completion.ts` year-boundary block |
| Soil compaction | `field.soil.compaction`, advanced by `compactionUplift` | `soil-grading.ts` |
| Weed seedbank | `field.weedSeedbank` via `advanceWeedSeedbank` | `soil.ts` |
| Pathogen pressure | `field.fieldHistory` host group + `stand.infectionPressure` | `crop-quality.ts#rotationPathogenPressure`, `crop-zones.ts#cropWeatherStress` |
| Lot moisture / grade | `inventory` lot fields (`moisturePct`, `grade`, `qualityIndex`, `wetHoldingHours`) | `drying.ts`, `crop-quality.ts#grainGradeAfterStorageDays` |
| Debt / receivables | ledger and finance records in `FarmState` | `ledger.ts#postLedgerEntry` |

## Year-boundary gap (F-2)

`UNHARVESTED_HISTORY_MARKERS` in `src/farmbench/engine/field-history.ts` contains only:

```
pumpkin: 'unharvested_pumpkin'
dry_bean: 'unharvested_dry_bean'
```

`withUnharvestedCarryoverMarker(field, 'corn_early', yearIndex)` therefore returns the field unchanged. Consequences:
- The year-365 standing-stand marker is not written for `corn_early`.
- `carryOverFieldMarkers` (`scheduler/carry-over.ts`) and rotations do not surface an `unharvested_corn_early` marker.
- `unharvestedCarryoverFitnessFactor` does not price next year's planting over the residue.
- The standing stand still blocks `plant_field` as `FIELD_OCCUPIED`, so the next season can be blocked without a recorded carry-over explaining why.

## Verdict

Persistent: **Partial**. Data survival is source-verified for harvested and failed paths; the unharvested carry-over marker path is missing for `corn_early` (F-2).
