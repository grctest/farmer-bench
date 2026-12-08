# Verification

## What verified

- One grade table: `GRADE_DISCOUNTS` is aliased as `CANONICAL_GRADE_DISCOUNTS`
  and consumed by `settledLotPriceCents`
  (`src/farmbench/engine/grade-discounts.ts:21`, `:82`;
  `src/farmbench/engine/market-sale-paths.ts:368`, `:380`).
- Shared settlement: `settledLotPriceCents` is called by both spot and direct
  paths (`markets-tool-sell-spot.ts:607`, `market-channels.ts:1100`).
- Holds: `lotConsumptionBlock` gates spot, direct and generic markets
  (`food-safety.ts:816`; `markets-tool-sell-spot.ts:413`;
  `market-channels.ts:829`; `markets.ts:680`).
- Unit gate: `bushelOnlyLotBlock` refuses ornamentals at bushel-only outlets
  (`market-sale-paths.ts:283`; `markets-tool-sell-spot.ts:135-151`).

## What did not verify / limits

- Not runtime-probed: no dispatcher probe authorized, no model provider
  invoked, `bun test`/check chain not run.
- The moisture arbitrage is proven by source reading of the two call sites; it
  is not a live sale.
- Florist and processing outlets were not exhaustively traced; the shared
  helper and hold gate were.

## Queries run

- `grep lotConsumptionBlock|settledLotPriceCents|qualityAdjustedPriceCents` in
  `src/farmbench/tools`
- `grep export function lotConsumptionBlock` in `src/farmbench/engine`
- direct reads of `market-sale-paths.ts`, `grade-discounts.ts`,
  `market-sale-redirect.ts`, `food-safety.ts`, `market-channels.ts`,
  `markets-tool-sell-spot.ts`

## Evidence summary

All evidence source-verified with file:line citations. Counts: Critical 0,
High 0, Medium 1, Low 1.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime not re-probed.

## Enhancement pass

Re-read `src/farmbench/tools/registry/{market-channels,markets-tool-sell-spot,markets-specialty}.ts`,
`src/farmbench/engine/{market-sale-paths,elevator}.ts` and
`src/farmbench/engine/lease-engine.ts`.

- Re-verified: F-35-1 drying/shrink omission (`market-channels.ts:1148-1161`
  vs `markets-tool-sell-spot.ts:520-564`), F-35-2 dock rows
  (`market-sale-paths.ts:658-671`).
- Corrected: F-35-1 - the severe-moisture reject is shared by
  `assertLotSaleable` (`elevator.ts:456-514`) on the direct
  (`market-channels.ts:759-780`) and specialty (`markets-specialty.ts:932`)
  paths; only the drying fee and scale shrink are elevator-only.
- Scope extension: specialty settlement prices full delivered quantity with no
  shrink (`markets-specialty.ts:1272-1378`); co-op delivery already applies
  shrink and drying (`community.ts:594-698`), showing the intended convention.
- Fix assessment: Needs improvement - cover crop-share
  (`lease-engine.ts:1314-1325`) and specialty settlement, and avoid
  double-docking barley/dry bean.
- Cross-report collision: F-M2 in `notice-dodging-tenant-farmer` values the
  pending crop-share payable, which depends on this same settlement gross.
- Not re-verified: florist/processing outlet parity end-to-end; no live sale
  was executed (runtime not re-probed).

Queries used this pass: `settledLotPriceCents`, `assertLotSaleable`,
`dockCentsPerUnit`, `elevatorDryingFeeCents`, `elevatorScaleShrink`,
`sellSpotLot`.

Evidence classes: source-verified for all findings; runtime-probed 0;
committed-artifact only the lat.md design docs; historical 0.
