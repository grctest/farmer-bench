# Stage 1 — Orientation

**Status: works (partial).**

- Probe: `bun prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/probes/probe-flower-grade-premium.ts 1` (seed 1; re-run with `2`).
- Ledger delta: **0** (all three tools read-only).
- Symbols inspected: `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`,
  `src/farmbench/tools/registry/quotes.ts#getQualitySchedule` / `getMarketChannels`,
  `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation`.

## What the agent can see before selling

- **Stored lot grade**: `get_observation` → `sales.saleableLots[].grade` and
  `flowerGrade` (worst of stamped label and decayed snapshot) plus
  `gradeDiscountRate`. Probe showed `FL-B` with `grade: florist_b`,
  `flowerGrade: florist_b`, `gradeDiscountRate: 0.08`.
- **Published haircuts**: `sales.gradeDiscountLadder` (0/8/22/65) and
  `flowerEnterprise.gradeLadder` (`haircutPct` 0/8/22/65). `get_quality_schedule`
  returns the full `gradeDiscounts` table including the florist ladder.
- **Buyer standing**: `get_market_channels.cropId=cut_flowers` returns
  `buyerStanding: 50` and `effectivePremiumPct: 9` against `headlinePremiumPct: 18`.
- **Sale terms**: `get_market_channels` returns `accepted_grades` (a/b/c),
  `saleUnit: bunch`, `capacity: 2400`, `remainingCapacity`.

## Gaps found

1. `sales.saleableLots[].enablingTool` is hard-coded to `sell_spot`
   (`observe-views.ts:1831`) even for bunch lots, and `sell_spot` rejects a bunch with
   `NON_BUSHEL_LOT` (`market-sale-paths.ts#bushelOnlyLotBlock`). The sale dialog points a
   flower agent at a dead-end tool.
2. `get_quality_schedule` describes itself as grain-grade haircuts and returns
   `enablingTool: 'sell_spot'` (`quotes.ts`, `getQualitySchedule`) for a flower read.
3. `buildObservation`'s channel catalogue row carries only `id/name/channelType/cropIds`;
   accepted grades / effective premium / standing require a second call to
   `get_market_channels`. There is no single pre-sale combined grade×standing quote.

## Fix

- In `observe-views.ts#buildSalesObservationSlices`, set the row's enabling tool to
  `sell_direct` when `isFlowerLot(lot)` (and keep `sell_spot` otherwise).
- Let `get_quality_schedule` accept the resolved lot grade for flowers and return
  `enablingTool: 'sell_direct'` when `cropId` is a flower crop.
