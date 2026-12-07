# Stage 6 - Lifecycle timing: right, too early, too late

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Chain | `build_fish_pond` -> `stock_fish_pond` -> `advanceAquacultureNight` -> `create_fish_harvest_work_order` -> `harvest_fish_pond` -> `sell_fish`, all registered in `src/farmbench/tools/registry/crop-animal-expansion.ts` | source-verified |
| Prerequisites | stock requires a built pond; harvest order requires stocked fish; harvest requires the order (handler checks) | source-verified |
| Timing | `FISH_GROWTH_DAYS = 120` published in the observation; season boundaries published | source-verified |
| Too early/late | early harvest = lower weight/grade; late = mortality and feed past day 120 and season-end risk | source-verified (design) |

## Findings

None new.
