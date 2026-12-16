# Stage 2 — Alternatives

Question: does `elevatorBuyerAlternatives` have a live caller and rank on net revenue, not headline
price?

## What works

- **source-verified** `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:612`) computes per buyer: gross `quantityBu * priceCentsPerBu`, basis, premium, drying fee, transport cost and queue idle cost, then `netRevenueCents = max(0, gross + basis + premium - drying - transport - queue)` and sorts by `netRevenueCents` desc, then queue wait, then buyer id (`elevator.ts:668-700`).
- **source-verified** It has a live caller: `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:522`), which is used by `get_elevator_matrix` (`:834`), `haul_load` (`:1036`), `settle_elevator` preview (`:1573`), `sell_spot` (`markets-tool-sell-spot.ts:311`) and storage overflow (`storage.ts:1963`).
- **source-verified** A reject disposition zeroes gross/basis/premium and reports `deferredBu = quantity` (`elevator.ts:685-698`), so a wet load cannot rank on price alone.
- **source-verified** Moisture discount is deliberately not deducted from net because the settlement path does not charge it (`elevator.ts:663-670`), keeping ranked net consistent with realized cash.

## What is missing

- **source-verified** `selectElevatorBuyer` (`elevator.ts:705`) wraps the ranking but has no live caller in `src/`; it is a public convenience only.
