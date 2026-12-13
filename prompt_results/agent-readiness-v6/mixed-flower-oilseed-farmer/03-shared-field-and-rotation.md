# Stage 3 - Shared field and rotation

Persona: mixed flower + oilseed sunflower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Crop plans are recorded | source-verified | `src/farmbench/engine/crop-plan.ts#recordCropPlan` | Persisted intent record; budget priced from caller assumptions |
| Rotation acceptance is visible and non-blocking | source-verified | `src/farmbench/engine/field-history.ts#rotationAcceptance` | Always accepts (agent free will) but applies interval and consecutive penalties with a 0.7 floor |
| History years are readable | source-verified | `src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop` | Used for interval pressure |
| History is written by crop-year | source-verified | `src/farmbench/engine/field-history.ts#withFieldHistory`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`withFieldHistoryOncePerCropYear`) | Flower writes once per crop year at the final cut; grain at harvest |
| Rotation diversity is measured | source-verified | `src/farmbench/engine/field-history.ts#rotationDiversityIndex` | Returns `undefined` for empty history (no fabricated 1) |
| Shared pathogen group | source-verified | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` | `sunflower`, `sunflower_flowers`, `cut_flowers`, `dry_bean` all `sclerotinia`; tight succession is priced |
| Zoned history rolls up | source-verified | `src/farmbench/engine/field-history.ts#mergeFieldZoneHistoriesToField` | Zoned histories fold into the four-season record |
| History invariants | source-verified | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | Bounds rotation history |

## Trace

- Public tool/action + schema: `record_crop_plan`, `plant_field`, `get_field_status`.
- Registration/availability: field_work/observe.
- Handler: crop-plan and planting handlers.
- Engine mutation: history row on harvest; rotation factor into planting fitness/quality.
- Scheduler/Night: history written at completion.
- Persisted state/invariants: four-season bounded history.
- Observation/alert: rotation penalty visible in field status/planning.
- Ledger/NAV: indirect via yield.
- Repeatability: each crop-year appends; repeat cut deduped by `(cropId, yearIndex)`.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes (through quality). Repeatable: yes.

Stage verdict: fully functional (source-verified). Both blocks write history and the sclerotinia host group prices tight succession rather than double-counting the same row.
