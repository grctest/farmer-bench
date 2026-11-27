# Stage 5 — Shrink and fees

The prompt asks whether `elevatorScaleShrink` and `elevatorDryingFeeCents` are deducted from paid bushels and reach cash. **Yes.** Both are live on the spot and elevator settlement paths, and the ticket prints them line-by-line. This disproves v1 F-04/F-09 concerns for the fee mechanics themselves.

## What works

- `elevatorScaleShrink` (`src/farmbench/engine/elevator.ts:217-250`) applies catalog `shrinkPctPerMoisturePoint` above the drying gate and returns `paidQuantityBu = quantity − shrinkQuantityBu`; `elevatorDryingFeeCents` (`:175-205`) charges the catalog per-point fee above the gate. [[lat.md/marketing-channels#Elevator and freight]]
- `sell_spot` calls both (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:353,369`) and passes `dryingFeeCents` plus `scaleSettlement.paidQuantityBu` into `sellSpotLot` (`:468-489`), so cash and inventory both reflect the deductions.
- `settle_elevator` does the same (`src/farmbench/tools/registry/logistics.ts:963,969`) and then posts dockage adjustments to the ledger (`:1184-1200`).
- Forward/deferred settlement reuses the same helpers (`src/farmbench/engine/marketing-contracts.ts:1000-1027`), so a wet contracted delivery is priced consistently with spot.
- `buildSettlementTicket` prints `moisture_shrink` and `drying_charge` as visible deductions (`elevator.ts:753-817`).

## What is broken or missing for an AI agent

- **F-03 — parallel paths.** `sell_spot` computes its own shrink/drying and does not use `buildSettlementTicket`; the quoted ticket from `get_elevator_matrix` may differ from the executed `sell_spot` deduction when different buyers/rates apply.
- `dryingFeePaidCents` is credited only in `settle_elevator` (`logistics.ts:949-958`), not in `sell_spot` (F-04), so a dried lot sold via `sell_spot` can pay the elevator fee twice.

## How to fix

- Route both sale tools through one settlement helper that consumes the same `buildSettlementTicket` and the `dryingFeePaidCents` credit.
- Add a seed-1 regression asserting `paidQuantityBu` and drying cents on a wet lot match the printed ticket.

## Evidence

Source-verified: `elevator.ts:175-250,753-817`; `markets-tool-sell-spot.ts:353,369,468-489`; `logistics.ts:963,969,949-958,1184-1200`; `marketing-contracts.ts:1000-1027`. Runtime probe unavailable (EIO), see folder README.
