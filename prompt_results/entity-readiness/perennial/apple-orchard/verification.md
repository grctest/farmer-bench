# Verification - apple

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/perennial-01-apple-orchard.md` in full.
- Source anchors: `engine/perennial-blocks.ts` (`PERENNIAL_PROFILES`,
  `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`,
  `perennialBlockFactor`, `sellPerennialFruitLot`, `perennialBlockValueCents`,
  `removeBlock`, `perennialBlockAlerts`, `perennialBlockView`),
  `engine/scoring.ts#computeNav`, `engine/lender.ts#lienSaleGuard`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the four-year bearing gate makes the fruit loop
unreachable in one run, and the NAV/resale bases differ.
