# Stage 3 - Cutting and curing

Mowing into a windrow, raking, and Night curing under seeded weather. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `manage_forage action=schedule operation=mow_forage|rake_forage|bale_forage` on the single `manage_forage` entry (order 25, `M/A/E`) | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`; `FORAGE_OPERATIONS` at `:31` | source-verified | Pass |
| Reachable | Unknown operation returns `VALIDATION_ERROR`; unknown crop `UNKNOWN_PRODUCT`; mow requires a field id and a cuttable stand/pasture | `registry-work-order-forage.ts:51-61,90-100` | source-verified | Pass |
| Preconditions | A mow is refused while a non-terminal harvest or forage mow order exists on the field (`PRECONDITION_FAILED` with the conflicting order id and reason) | `registry-work-order-forage.ts:65-89` | source-verified | Pass |
| Zone scope | Follow-up rake/bale orders refuse zone arguments and must use the mowed area; a windrow without recorded cut acreage is refused | `registry-work-order-forage.ts:138-167` | source-verified | Pass |
| Executed | Work-order completion routes through `applyForageWorkOrderCompletion` into windrow state; a windrow records cut acres, day and status | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` | source-verified | Pass |
| Night curing | `advanceForageNight` cures each windrow with `advanceCuring(record, seed, clock.day)` unless it is already baled or was cut today; curing uses the seeded weather stream | `forage.ts#advanceForageNight` (`:692-698`) | source-verified | Pass |
| Single caller | `advanceForageNight` is invoked from exactly one place in the labor system, so it cannot double-advance | `src/farmbench/engine/labor-system.ts:549` | source-verified | Pass |
| Effective | Moisture and quality move with curing; rain/moisture affect bale quality and combustion risk later | `forage.ts#advanceCuring`; `#advanceForageNight` | source-verified | Pass |
| Alerts | Alerts name the next action (`manage_forage`, `sell_forage`) with unique notice ids | `forage.ts#uniqueNoticeId`; combustion notice at `:782-794` | source-verified | Pass |
| Rejections | Blocked cutting returns a reason and enabling tool; no order or cash is committed | `forageCutBlockReason`; `registry-work-order-forage.ts:99-136` | source-verified | Pass |

## Notes

- Curing is weather-seeded and Night-driven, so an agent must plan around work windows rather than assume instantaneous dry-down (source-verified).
- The single Night caller is the key anti-double-advance evidence the prompt asked for (source-verified).
