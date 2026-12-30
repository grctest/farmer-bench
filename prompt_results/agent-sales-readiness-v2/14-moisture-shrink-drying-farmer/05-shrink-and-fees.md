# Stage 5: Shrink and fees

## Scope

Trace `elevatorScaleShrink` and `elevatorDryingFeeCents` into the settlement ticket and net cash.

## Docs consulted

- `lat.md/enterprise-economics.md#Chains and sale paths` — `settledLotPriceCents` and the sale-path settlement rules.
- `lat.md/crop-operations.md#Hauling and storage` — elevator handling, drying and shrink.
- `lat.md/marketing-channels.md#Elevator and freight` — the documented elevator settlement path.

## What works (`source-verified` + `runtime-probed`)

- `elevatorScaleShrink` applies `shrinkPct = (moisturePct - dryingGatePct) × shrinkPctPerMoisturePoint` and returns `paidQuantityBu` ([elevator.ts:210-247](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:210)). At 20% corn, gate 15, rate 1.35: **67.5 bu** shrink on 1,000 bu → **932.5 paid bu**.
- `elevatorDryingFeeCents` charges `quantity × feeRate × (moisturePct - gate)` above the gate ([elevator.ts:168-204](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:168)). At 6c/bu/point: **30,000c** on 1,000 bu.
- Both reach real cash:
  - `settle_elevator` calls `wetLotSettlementAdjustment` ([logistics.ts:1793](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:1793)), which reproduces the same shrink and fee math ([market-sale-paths.ts:495-570](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts:495)); it then calls `sellSpotLot` with `paidQuantityBu` and `dryingFeeCents` ([logistics.ts:2035-2060](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:2035), [markets.ts:951-1120](/workspace/farmer-bench/src/farmbench/engine/markets.ts:951)).
  - `sell_spot` uses the same `wetLotSettlementAdjustment` ([markets-tool-sell-spot.ts:550-600](/workspace/farmer-bench/src/farmbench/tools/registry/markets-tool-sell-spot.ts:550)).
  - `elevatorScaleShrink`/`elevatorDryingFeeCents` directly settle co-op delivery ([community.ts:736-755](/workspace/farmer-bench/src/farmbench/tools/registry/community.ts:736), `#1101-1120`), forward-contract delivery ([marketing-contracts.ts:1379-1415](/workspace/farmer-bench/src/farmbench/engine/marketing-contracts.ts:1379)), and the Night limit-order fill ([market-system.ts:1843](/workspace/farmer-bench/src/farmbench/engine/market-system.ts:1843)).
- Seed-1 probe on 20% corn:
  - `settle_elevator`: cash delta **347,663c** = 932.5 paid bu × 405c − 30,000c fee (grade haircut embedded in the 405c).
  - `sell_spot`: cash delta **346,779c** = 377,663c gross − 30,000c fee − 884c friction.
  - Both amounts are ledgered; the state balance changed and the lot was consumed.

## What is broken or missing

1. **The two published helpers are not actually the spot/elevator settlement authority.** `settle_elevator` and `sell_spot` do not call `elevatorScaleShrink` or `elevatorDryingFeeCents`; they call `wetLotSettlementAdjustment`, which duplicates the same formulas inline. The values match today, but a rate or rounding change to the published helpers would silently diverge from the main cash path.
2. **`get_elevator_matrix` does not use either shrink helper at all.** Probe: it advertised 430,000c (spot) and 439,000c (co-op contract) against actual payouts of 347,663c and 355,123c. The preview has no `shrinkQuantityBu` line and no grade line ([logistics.ts:946-961](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:946)).
3. **The matrix mislabels an advisory moisture discount as a grade discount.** `get_elevator_matrix` passes `gradeDiscountCents: chosen.discountCents` ([logistics.ts:953](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:953)), but `chosen.discountCents` comes from `elevatorBuyerAlternatives` as the unused `moistureDiscountCentsPerPoint` amount ([elevator.ts:593-604](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:593)). When a channel sets that rate, the preview would print a moisture discount labeled as a grade discount.
4. **The scale-shrink rate is duplicated in `wetLotSettlementAdjustment`**, so the `lat.md` claim that `elevatorScaleShrink` is the settlement helper is only true for co-op/forward paths.

## Fixes

- Make `wetLotSettlementAdjustment` delegate to `elevatorScaleShrink` and `elevatorDryingFeeCents` (or have `settle_elevator`/`sell_spot` call them directly) so one formula owns the rate and rounding.
- Have `get_elevator_matrix` compute the same `wetLotSettlementAdjustment` + `settledLotPriceCents` result as `settle_elevator`; include `shrinkQuantityBu`, `paidQuantityBu`, and the grade line.
- Rename the preview's `gradeDiscountCents` source: pass the real grade haircut from `gradeDiscountFromPriceCents`/`settledLotPriceCents`, and keep the advisory moisture discount separate or omit it.
- Add a regression test asserting `get_elevator_matrix.settlementCents === settle_elevator.settlementCents` for a wet lot.

## Evidence

- `source-verified`: `elevator.ts#elevatorScaleShrink`/`#elevatorDryingFeeCents`, `market-sale-paths.ts#wetLotSettlementAdjustment`, `markets.ts#sellSpotLot`, `logistics.ts#settle_elevator`, `community.ts`, `marketing-contracts.ts`, `market-system.ts`.
- `runtime-probed`: seed-1 wet settlement (347,663c), spot sale (346,779c), matrix preview (430,000/439,000c) and co-op/spot ticket lines.
