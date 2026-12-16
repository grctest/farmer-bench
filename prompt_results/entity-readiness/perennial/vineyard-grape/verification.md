# Verification - grape

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/perennial-02-vineyard-grape.md` in full.
- Source anchors: `engine/perennial-blocks.ts` (profiles and block lifecycle),
  `engine/scoring.ts#computeNav`, `engine/lender.ts#lienSaleGuard`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; the three-year bearing gate and the NAV/resale
basis split are open.
