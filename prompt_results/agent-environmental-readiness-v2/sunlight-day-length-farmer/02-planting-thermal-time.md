# Stage 2 - Planting for thermal time

Whether a planting order settles into a stand whose development runs from the
sowing date. **Source-verified**; no runtime probe was run.

## What works

- `plant_field` books planting orders through
  `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`;
  completion opens a stand via `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`
  with `plantingDay`/`plantingYear` from the completed clock, base/upper
  temperatures from the catalog and `vernalizationIncluded` from the catalog
  flag (~1117-1132). Development is stand-relative, not calendar-flat.
- Planting windows come from `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`
  (~183-256, catalog windows converted to run days plus calibrated tiers), and
  a cold seedbed warns and lowers predicted germination; planting is refused
  only at zero predicted seed quality
  (`src/farmbench/tools/registry-work-order-planting.ts`, ~1440-1464). The zone
  path warns on the same cold-seedbed vocabulary
  (`src/farmbench/engine/crop-zones.ts`, ~358-373).
- The planting result now publishes the harvest horizon - `requiredHorizonDays`,
  `horizonDays`, `harvestYearOffset`, `requiresMultiYear` - for whole-field
  (~1727-1763) and zoned (~2270-2277) bookings. For winter wheat this reads
  `requiresMultiYear: true`.

## Gaps for an agent

- **The horizon fields are notice-only.** Winter wheat's catalog window is
  Aug 25-Oct 5 with a harvest window of July 5-20 `year_offset: 1`
  (`src/farmbench/catalog/data/crops/winter_wheat.json`, ~11-58), so a planting
  in year 0 can never be harvested in a 365-day run. Seed and work-order costs
  still settle; the tool discloses the horizon but does not refuse or offer an
  in-run alternative (Critical, C1).
- Variety ranking uses a flat `SEASON_GDD_PER_DAY` (12) for the remaining
  season rather than weather-derived GDD
  (`src/farmbench/engine/varieties.ts#remainingSeasonGddForDay`, ~244-255;
  returned as `rankedVarieties`, ~1747-1754).
- No tool returns a projected GDD-to-stage timeline for each candidate planting
  day inside the window; the agent gets a window and a soil gate, not a
  thermal-time comparison (Low).
- The zone planting path sets `vernalizationIncluded` only when
  `cropId === 'winter_wheat'` (`crop-zones.ts`, ~556) instead of reading the
  catalog flag, so a second vernalizing crop would silently lose its gate on
  zones (part of M3).

## Verdict

**Reachable and functional**: stands open with a sowing stamp and accumulate
from it. The winter-wheat horizon is disclosed but remains an unharvestable
in-year investment.
