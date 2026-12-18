# Stage 6 - Harvest settlement

## What works (source-verified)

- Heat loss enters `cumulativeQuality` through the daily quality product and
  therefore harvested bushels: harvest derives biological yield from
  `yieldPotentialPerAcre x cumulativeQuality`
  (`src/farmbench/engine/yield.ts#biologicalYield` lines 29-34;
  `crop-completion-harvest.ts` lines 676-679), applies moisture loss and the
  calibrated shatter factor (lines 804-829), then mints the graded lot with a
  value factor and revenue (`crop-quality.ts#harvestQualityOverlay`,
  `harvest.ts#harvestToInventory`).
- `floweringHotDays` is carried onto the harvest lot's `harvestReport`
  (`crop-completion-harvest.ts` lines 1543-1545), so the heat event is
  auditable after the fact, and `shatterLossPct`/`shatterFactor` are stamped
  beside it (lines 1537-1540).
- The harvest explain block reads the same moisture/test-weight/quality
  helpers as settlement (`observe-views.ts#harvestExplainView`, lines
  2970-3278), and now includes a `shatter-loss` row.
- The zoned harvest path uses the same `harvestShatterFactor` and a single
  yield formula (`crop-zones.ts#zoneHarvestYieldPerAcre`, lines 1189-1220;
  `crop-zone-commit.ts` lines 614-632).

## Gaps for an agent

- The explain block has no row for flowering heat; the loss is hidden inside
  `stand-quality` (`observe-views.ts` lines 3154-3158; Low, L2).
- Standing shatter is absent from settlement entirely (High, H2), so the
  pre-harvest dryness loss never reaches bushels or revenue.
- The explain block re-derives the shatter formula rather than sharing
  `harvestShatterFactor` (Low, L3).
- `HarvestSummaryRecord` does not carry `floweringHotDays` or `shatterLossPct`,
  so the year recap loses the heat/shatter outcome after rollover (Low, L6).

## Verdict

**Functional for harvest-time factors**: heat quality loss and harvest shatter
reach harvested bushels and revenue. Attribution (heat row) and the standing
loss are incomplete. No runtime probe was run.
