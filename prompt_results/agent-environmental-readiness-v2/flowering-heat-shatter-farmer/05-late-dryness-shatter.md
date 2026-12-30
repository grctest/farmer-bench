# Late dryness and shatter

## Scope

Does late-season dry weather produce a shatter loss that reduces standing crop before harvest?

## Status

- Evidence class: `runtime-probed` + `source-verified` + `derived`
- Outcome: **delay shatter is live at settlement; weather/dryness does not reduce the standing crop; the standalone alert is cosmetic and the outlook is unreliable**

## What works

- `src/farmbench/engine/timing-curves.ts#shatterLossFactor` is the single generic curve: `1 - daysDelayed × (0.004 + 0.01 × max(0, 20 - moisturePct) / 20)`, floored at 0. It is also used by `standingShatterPct` at a fixed 20 % moisture basis.
- The calibrated soybean curve is real: `CALIBRATED_DRYDOWN.soybean.shatterThresholdMoisturePct = 11.0`, `shatterBuPerAcrePerPctBelow = 0.5`, implemented by `soybeanShatterBushelsPerAcre` in `src/farmbench/engine/calibrated-weather.ts` and capped at 50 % in `harvestShatterFactor` (`src/farmbench/engine/crop-completion-harvest.ts`).
- `harvestShatterFactor` is called by addHarvestCompletion and the zoned harvest path; its value is multiplied into `harvestedYieldPerAcre` (`harvestedYield(..., (1 - harvestLossPct/100) * calibratedShatterFactor, ...)`) and is reported in the lot's `harvestReport` as `shatterFactor` / `shatterLossPct`.
- Runtime harvest probe on seed 1, corn, 40 acres, mature on run day 240:
  - harvest on day 245 (5 days delayed): `shatterFactor: 0.98`, `shatterLossPct: 2`, `harvestedYieldPerAcre: 187.898`, lot quantity 3,647 bu, value 1,575,504 cents;
  - harvest on day 260 (20 days delayed): `shatterFactor: 0.92`, `shatterLossPct: 8`, `harvestedYieldPerAcre: 160.083`, lot quantity 3,107 bu, value 1,342,224 cents.
  So the delay/dryness curve does reduce harvested bushels and revenue at settlement.

## What is broken or missing

### 1. Standing shatter is computed and alerted, but never settled (FH-07, [High])

`src/farmbench/engine/phenology.ts#advanceCropStandTick` writes `stand.shatterPct = max(existing, standingShatterPct(daysStanding))` for a mature stand. A source search over `src/farmbench` finds only one reader: the alert block in `src/farmbench/engine/observe-alerts.ts` (`crop:standing_shatter`). The harvest path recomputes its own factor from `harvestMoisturePct` and `daysDelayed` and never reads `stand.shatterPct`.

This means the agent's "has shed 15 % of its grain standing" alert is not the number the settlement applies. On the default zoned fields the alert is not emitted at all (FH-01). The promise in the prompt question — "a shatter loss that reduces standing crop before harvest" — is not met.

### 2. Dry weather before harvest is not a direct shatter driver (FH-12, [Medium])

For non-soybean crops, `shatterLossFactor` returns exactly 1 when `daysDelayed === 0`; the `dryness` term only applies once the harvest is delayed. `standingShatterPct` uses the constant `STANDING_SHATTER_MOISTURE_PCT = 20` and only days past maturity; it never uses actual weather/soil moisture/RH. So a dry, timely harvest of corn or sorghum does not shatter; only a late harvest does. The soy curve is the only moisture-only path. The lens's "late-season dryness" is therefore not a standalone hazard for most crops.

### 3. `get_field_harvest_outlook` is not the standing crop's outlook (FH-08, [Medium])

`src/farmbench/tools/registry/quotes.ts#getFieldHarvestOutlook`:

- starts a fresh 7-day drydown from `maturityMoisturePct` (default 30) instead of the stand's maturity date and actual weather history;
- passes `daysDelayed: 0` to `harvestShatterFactor` (`quotes.ts` around line 1189), so the shatter risk is always 0 for every non-soybean crop;
- does not use `stand.shatterPct`;
- sets `enablingTool: 'get_field_microclimate'`, which is not the shatter read.

A mature corn/soybean state at run day 230 and 300 produced `predictedMoisturePct` 29.1 and 30.8 and `shatterRiskPct: 0` for both, even though the actual settlement path uses maturity-anchored drydown and a live delay curve. On the default zoned field it is also blind (FH-01).

### 4. Calibration record is provisional and low confidence

The shatter base rate is registered as `shatter-loss-base-per-day` = 0.004/day in `src/farmbench/catalog/provisional.ts`, with a 30 % tolerance and `confidence: 'low'` (`calibration.ts` band 0.003–0.006); the soybean moisture band is likewise provisional (`calibrated-moisture-bands`). This is within the published band and is not a functional break, but the "late dryness" claim has no source-backed calibration.

## Fixes

1. **Make one shatter authority** — update `src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor` (and its zoned caller) to consume the stand's already-accrued `shatterPct` instead of recomputing a parallel delay term. For example:
   - use `stand.shatterPct` for the delay/base share;
   - add only the incremental dryness share (e.g. `(1 - shatterLossFactor(harvestMoisturePct, 1))` or a moisture-only helper);
   - do not multiply both the base and the dry term twice.
   This makes the alert and the settlement agree and turns the standing projection into a real pre-harvest loss.
2. **Feed weather dryness into the standing accrual** — pass the current/recent field moisture/heat (or a dry-day indicator) into `standingShatterPct` so a dry spell past maturity sheds grain even before a harvest order is booked. Keep the constant basis only as a fallback.
3. **Fix the harvest outlook** — compute the outlook from the stand's maturity ordinal and weather since maturity (the same as `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`), use the actual `harvestDelayDays` and the stand's `shatterPct`, and set `enablingTool: 'harvest_field'`. Do not default to 30 % moisture when a stand exists.
4. **Expose the shatter risk on the field read** — add `shatterPct`/`shatterRiskPct` and the contributing dry-weather/delay days to the per-zone and field-level reads (with proper zoned fallback), and to `explain.yieldLimiters` as a dedicated `standing-shatter` entry.
5. **Calibrate** — add a source-backed replacement or explicitly tag the per-crop shatter slopes as provisional on the field readout, as is already done for the soy curve.

