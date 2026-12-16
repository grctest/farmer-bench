# Verification - canola

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/crops-08-canola.md` in full.
- Source anchors: `catalog/data/crops/canola.json`, `catalog/seed-populations.ts`,
  `engine/crop-quality.ts` (legume exclusion, shatter, rotation),
  `engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC`, `engine/crop-completion.ts`
  (CAN-05 stand branch), `engine/bees.ts`, `engine/harvest.ts`,
  `engine/market-sale-paths.ts`, `engine/storage-logistics.ts`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the legume exclusion and stand haircut are
source-verified; economic viability not established.
