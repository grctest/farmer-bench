# Stage 1 - Identity and line profile

`POSTHARVEST_LINES` loads the four named kinds (plus `flower_grading`), the cap is 8, and the 7-day constant is a processing window rather than shelf life.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Exposed | `POSTHARVEST_LINES` | `src/farmbench/engine/postharvest.ts:45-101` | Pass |
| Bounded | `MAX_POSTHARVEST_LINES = 8` | `postharvest.ts:160` | Pass |
| Window | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` | `postharvest.ts:167` | Pass (different meaning) |
| Shelf life | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` | `postharvest.ts:185` | Pass |
| Observable | `get_postharvest_status` | `src/farmbench/tools/registry/crop-animal-expansion.ts:136-180` | Pass |

## Trace

- Profiles: `wash_pack` (1.2M c, 4000 kg/day), `hydro_cooler` (0.9M, 6000), `forced_air_cooler` (0.7M, 5000), `grader_sizer` (0.5M, 8000), plus `flower_grading` (0.35M, 300) (`postharvest.ts:45-101`).
- `MAX_POSTHARVEST_LINES = 8` is a separate cap from `MAX_PROCESSING_LINES = 6` (`postharvest.ts:160`).
- The 7-day window governs retained `processedKg` day keys, capped to `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3` (`postharvest.ts:167-177`).
- `get_postharvest_status` returns lines, profiles, processed kg and remaining capacity (`crop-animal-expansion.ts:136-180`).

## Verdict

Fully functional for identity; the prompt's "7-day window = shelf life" premise is wrong (see PH-B).
