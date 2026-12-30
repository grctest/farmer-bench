# 06 — NAV agreement: `computeNav` vs `forcedLiquidationNav` vs the read surfaces

## Contract (lat.md)

`lat.md/scoring.md`: "NAV is the single source of truth for farm value";
`computeDetailedNav`, `reconcileNavBreakdown` and `navBasisLabels` keep parts
summing to the whole, and `navFor` returns the same map as `bucketBases`.

## What the code does

`computeNav` (scoring.ts:1141) and `forcedLiquidationBreakdown` (~1487) both
call the same `navCore`/`collectRawSums`/`assembleNav` fold, differing only in
the haircut table (`RAW_HAIRCUTS` vs `FORCED_LIQUIDATION_HAIRCUTS`). So the two
bases are internally consistent bucket-for-bucket.

However, three public read surfaces compute different totals for the same
state:

1. `get_nav_breakdown` (`observability.ts:1591`) →
   `computeDetailedNav(state)` (no `openingState`) then
   `withNpcCapacityAdjustmentForState` → `holding.totalCents`.
2. `get_insolvency_status` (`finance.ts:1873`) → `computeNav(state).total`
   (no `openingState`, no occupancy adjustment).
3. `get_observation` (`observe.ts:6060`) → `terminalNavCents(state,
   'completed')` → `scoreFarmRun` → `computeNav(state, pricers, state)` plus
   occupancy adjustment (uses `openingState = terminalState`).

Additionally, `computeNav(state)` and `computeNav(state, undefined, state)`
differ because `environmentalQualityBreakdown(state, openingState)` prices the
herd value delta against `openingState`; the no-opening call falls back to the
raw herd value.

## Evidence class

`runtime-probed` (seed 1, day 1, morning):
- `computeNav(state).total` = **22,137,700**
- `computeNav(state, undefined, state).total` = **22,178,500**
  (environmentalQuality −2,900,182 vs −2,859,382, delta 40,800)
- `npcCapacityNavAdjustmentCents` = −35,420 (no-opening) / −35,486 (opening)
- `get_nav_breakdown` holding total = **22,102,280**, forced = **17,357,733**
- `get_insolvency_status` `navCents` = **22,137,700**
- `get_observation` `finance.navCents` = **22,143,014**

Spread between the lowest and highest public figure: **40,734c**.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- The holding/forced fold itself is consistent (same buckets, same haircuts,
  reconciliation balanced).
- **Finding (HIGH, F5):** the public NAV read surfaces disagree by up to
  40,734c for the same state because they differ on `openingState`, the
  occupancy adjustment, and detail wrapping. `get_insolvency_status` also
  presents a plain `computeNav` total that omits the occupancy adjustment.
  Fix: a single `navSnapshot(state, openingState?)` publisher returning
  `{ holding, forced, totalCents }` that all three surfaces call, with the
  occupancy adjustment applied once and `openingState` passed consistently.
