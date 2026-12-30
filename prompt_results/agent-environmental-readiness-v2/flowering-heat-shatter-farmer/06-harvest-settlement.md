# Harvest settlement

## Scope

Do the heat and shatter factors flow into real harvested bushels and revenue?

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **yes for the lethal heat kill and the delay/dryness shatter; the graded flowering-heat path is too small to matter and is not reconcileable from the harvest report**

## What works

- `harvest_field` creates a real harvest work order, binds the combine and, on completion, `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`:
  - computes `biologicalYieldPerAcre = biologicalYield(yieldPotentialPerAcre, cumulativeQuality)` from the stand's season quality;
  - applies `harvestLossPct` and `calibratedShatterFactor` via `harvestedYield(...)`;
  - writes a `CommonLot` with quantity, moisture, grade, test weight, value and a `harvestReport` containing `yieldPotentialPerAcre`, `biologicalYieldPerAcre`, `harvestedYieldPerAcre`, `cumulativeDailyQuality`, `qualityHistory`, `shatterFactor`, `shatterLossPct` and `floweringHotDays` when present.
- Runtime harvest probe (seed 1, corn, 40 acres; the test state had two 20-acre zones; the first completed zone is shown):
  - mature day 240 → harvest day 245: `harvestedYieldPerAcre 187.898`, `shatterFactor 0.98`, `shatterLossPct 2`, lot quantity 3,647 bu, value 1,575,504 cents;
  - mature day 240 → harvest day 260: `harvestedYieldPerAcre 160.083`, `shatterFactor 0.92`, `shatterLossPct 8`, lot quantity 3,107 bu, value 1,342,224 cents.
  The per-acre and lot numbers reconcile with the settlement helpers, and the shatter component is real.
- A heat-killed stand is not marketable: `runTick` at seed 1 day 136 sets `stage: 'failed'`, `deathCause: 'heat'`, `cumulativeQuality: 0.02`; `harvest_field` refuses a failed stand (the agent must terminate) and the crop's revenue is effectively zero.
- `applyHarvestCompletion` also persists a `HarvestSummaryRecord` (`src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`) with bushels, grade, revenue, cost and net.

## What is broken or missing

### 1. The harvest report does not expose a flowering-heat loss line (FH-13, [Medium])

The report carries `floweringHotDays` only when the stand field exists, but no `floweringHeatFactor`, `floweringHeatLossPct`, or grain-set factor. The yield effect is buried inside `cumulativeDailyQuality` and `qualityHistory[].thermalQuality`. The agent sees a lower `harvestedYieldPerAcre` but cannot attribute it to heat versus water, nitrogen, or pests. `harvestExplainView` likewise only emits a generic `stand-quality` limiter.

### 2. The default zoned path hides the settlement inputs (FH-01, [Critical])

`get_field_status` / `get_observation` do not show the zone stand's GDD, flowering date or `floweringHotDays`, and `get_zone_detail` returns only `stage`. The `harvestReport` on the lot does include the yield numbers, but the pre-harvest state is opaque (see [02-stage-tracking.md](02-stage-tracking.md)).

### 3. Standing shatter is not part of the settlement (FH-07, [High])

`harvestShatterFactor` recomputes loss from harvest moisture and days since maturity; `stand.shatterPct` is not read. The standing-shatter alert and the settled shatter can disagree, and in the zoned path the alert is not emitted at all (see [05-late-dryness-shatter.md](05-late-dryness-shatter.md)).

### 4. Handoff friction at the harvest boundary (low)

On a late-season day, `harvest_field` returns `FROST_RISK` unless `frost_override: true` (expected, as documented by `harvestFrostRefusal`); on the same call, a missing capable combine returns `NO_CAPABLE_EQUIPMENT` with an enabling tool. Both are good, actionable refusals. The remaining friction is that the outcome of a zone fan-out is not summarized in the harvest order response in human terms; the agent must inspect `lots` and `zoneResults`. Not a bug, but a usability gap for a 365-day agent.

## Fixes

1. **Publish an attributable harvest breakdown** — add a `floweringHeatLossPct` / `floweringHeatFactor` (and the same pair for drought/water) to `harvestReport` in `applyHarvestCompletion`, computed from the stand's persisted heat-grain-set factor. Feed the same value into `harvestExplainView` as a `flowering-heat` limiter.
2. **Make the stand's heat state durable** — persist the final grain-set factor on the stand at maturity, so it survives the zoned-to-field boundary and the `harvestReport` can state it even after the stand is removed from the field.
3. **Consume `stand.shatterPct`** — use a single settlement authority (see [05-late-dryness-shatter.md](05-late-dryness-shatter.md)) and include the settled shatter and the standing shatter in the report; include the days delayed and the moisture basis so the number can be audited by the agent.
4. **Surface the settlement explain on `get_field_status`** — `get_observation` already returns `explain` via `projectFieldBlocks`; add the same block to the per-field and per-zone status read with the zoned fallback so the agent does not have to know to call two different tools.
5. **Add a lot-level roll-up to the harvest order response** — summarise the completed zone lots (quantity, grade, revenue) in the `harvest_field` response so an agent does not have to diff `get_inventory` to know whether the booking settled.

