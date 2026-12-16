# Verification - sugar_beet

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-13-sugar-beet.md` in full.
- Source anchors: `catalog/data/crops/sugar_beet.json`, `catalog/data/equipment.json`,
  `engine/crop-quality.ts` (`SUGAR_BEET_QUALITY_BANDS`, `sugarBeetQuality`,
  `rootHoldingDays`, clamp multipliers, `advanceStoredCropQuality`),
  `engine/market-sale-paths.ts`, `engine/timing-curves.ts`,
  `engine/scheduler/machine-capability.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).
Tonne-lot coop delivery was not executed or traced to an outlet handler line.

## Result
Overall **Partially functional**; quality/value-factor mechanics are source-live;
clamp-clock and tonne-lot delivery gaps are open; economic viability not established.
