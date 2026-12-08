# Honey bees (`bees`) consequence audit

## Scope
The `bees` catalog entity (housing `apiary`, feed `sugar-syrup`, products `honey_extracted` and
`pollination`, cap 30 colonies), persisted colony ids `B-<n>`, plus honey lots, pollination contracts,
apiary siting, hive value and the dispose/sell exits. Source audited under `src/farmbench`. No source,
tests, catalogs, config or `lat.md/` were modified.

## Run identity (fixed evidence setup)
- seed `42`, ruleset `standard`, opening scenario "standard diversified farm", horizon `365` days
  (730 for winter survival/carry-over reasoning), observability `full`, livestock detail `herd`,
  perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- **Runtime not re-probed.** No dispatcher probe was authorized.

## Evidence classes used
source-verified (all claims); committed-artifact none; runtime-probed none; historical none relied on.

## Overall verdict
**Partially functional.**

**Original verdict -> enhanced verdict: Partially functional -> Partially functional.**

**Enhancement pass:** five findings re-verified against current source - 3 confirmed, 2 corrected,
0 invalidated, 0 new. B4's herd-health caller now exists (bees.ts:1273-1274, 1819-1831); B1's
scope was widened to the buyer-standing/withdrawal gates the hive sale also skips. Runtime not
re-probed.

- **Technical support: partially functional.** Colony physics (`updateColony`), mite threshold,
  winter/storage settlement, grading, buyer standing, pollination factor, split gate, id high-water,
  hive sale and dead-colony disposal are implemented with real callers. Remaining defects: hive resale
  is not grade/taint-scaled, two divergent drift authorities, and a queenless colony still counts as an
  effective pollination hive.
- **Economic result: functional.** Honey grade multipliers, oversupply discount/storage cost,
  pollination fee share and hive book value all reach cash/NAV. Support cost (feed, treatment, water,
  moves) is real and separate from revenue.

## Coverage caveats
- Not every `manage_bees` action branch was exhaustively enumerated; the traced paths are establish,
  split, harvest, contracts, upkeep, sell-hive and dispose-colony.
- Mite spread between neighbouring colonies was not found in source (reported as a gap).
- No probe: winter-loss fractions and parity outcomes are source-derived.

## Files
`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
