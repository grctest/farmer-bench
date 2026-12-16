# Verification - strawberry

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/perennial-05-strawberry-planting.md` in full.
- Source anchors: `engine/perennial-blocks.ts` (profiles, bearing gate, grade,
  sale, NAV, removal, provisional tag), `engine/scoring.ts#computeNav`,
  `engine/lender.ts#lienSaleGuard`, `catalog/provisional.ts#PROVISIONAL_REGISTER`,
  `catalog/source-register.ts#SOURCE_REGISTER`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; in-year harvest is reachable but the yield/price
provenance is unverified and the NAV/resale split remains.
