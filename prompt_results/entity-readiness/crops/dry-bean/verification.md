# Verification - dry_bean

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-10-dry-bean.md` in full.
- Source anchors: `catalog/data/crops/dry_bean.json`, `core/units.ts`,
  `engine/drying.ts` (`DRY_BEAN_MAX_DRYING_AIR_TEMP_C`, `maxDryingAirTempCForCrop`,
  `cropHeatDamageShare`), `engine/crop-quality.ts` (host groups, severe gate,
  stored quality), `engine/storage-logistics.ts`, `engine/harvest.ts`,
  `engine/market-sale-paths.ts`, `engine/state/invariants.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the 35 C drying ceiling and storage-sensitivity
chain are source-live; economic viability not established.
