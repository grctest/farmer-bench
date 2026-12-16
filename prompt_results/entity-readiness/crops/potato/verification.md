# Verification - potato

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-12-potato.md` in full.
- Source anchors: `catalog/data/crops/potato.json`, `catalog/data/equipment.json`,
  `engine/crop-quality.ts` (`potatoCureOutcome`, `potatoBlightPressure`,
  `potatoCellarRotSharePct`, `advanceStoredCropQuality`), `engine/yield.ts`,
  `engine/crop-kill-gates.ts`, `engine/market-sale-paths.ts`,
  `engine/scheduler/machine-capability.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the cure-clock and storage-band gaps are open;
economic viability not established.
