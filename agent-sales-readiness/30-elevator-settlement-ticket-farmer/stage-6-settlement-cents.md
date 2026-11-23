# Stage 6 — Settlement cents

The question is whether `elevatorSettlementCents` matches the ticket total posted to cash. **The posted number is real and the ticket reconciles to it, but `elevatorSettlementCents` is not on the live path at all**, so the documented calculator and the live settlement are two different formulas that happen to share inputs.

## What works

- `elevatorSettlementCents` (`src/farmbench/engine/elevator.ts:246-256`) is a bounded `max(0, quantityBu*price − discountCents − dryingCents)`; when fed the same deductions it equals the ticket's net by construction, and unit tests pin it (e.g. `tests/unit/engine/insurance-leases-safety-upkeep.test.ts:63` expects 48,500 for `(100,500,1000,500)`).
- The live cash effect is genuine: `sellSpotLot` debits `cash` by `revenueCents` and credits `crop_sales` by gross (`src/farmbench/engine/markets.ts:419-423,445-484`), dockage adds a `cash` credit / `marketing` debit (`src/farmbench/tools/registry/logistics.ts:870-893`), queue idle adds another (`logistics.ts:899-919`), and `data.revenueCents`/`netRevenueCents` (`:1007-1008`) report the results after adjustment.
- `netCents` on the ticket (`elevator.ts:757-758`) equals `finalRevenue − queueCostCents` (`logistics.ts:871,899-918,1008`) up to the `round(shrinkBu*price)` vs `round(paidQuantity*price)` rounding boundary. [[lat.md/marketing-channels#Elevator and freight]]

## What is broken or missing for an AI agent

- **F-01 — no production caller.** `elevatorSettlementCents` appears only at `elevator.ts:246`, in public barrels (`src/farmbench/public/engine.ts:479`, `engine-markets.ts:38`) and in four test files (`tests/unit/engine/extended-systems-acceptance.test.ts:50,358,966`; `tests/unit/engine/insurance-leases-safety-upkeep.test.ts:13,63,98`; `tests/unit/runner/protection-harvest-dispatcher.test.ts:22,540-542,641`; `tests/unit/engine/equipment-market-storage-calibration.test.ts:26`). `settle_elevator` builds and returns `buildSettlementTicket(...).netCents` instead (`logistics.ts:923-934,1009`). [[lat.md/marketing-channels#Elevator and freight]]
- **F-01 — the helper ignores half the ticket.** `elevatorSettlementCents` accepts only one aggregate `discountCents`, while the live ticket deducts moisture shrink, drying, cracked, mixing, inspection and queue separately (`elevator.ts:731-744`); an agent passing only `data.gradeDiscountCents` (`logistics.ts:982`) to it will not reproduce `netCents`.
- **F-06 — the no-lot calculator branch is a different, non-settling number.** Calling `settle_elevator` without `lotId` returns `OK` with `data.settlementCents = quantityBu*callerPrice − discount − drying` and `calculator:true` (`logistics.ts:566-577`), with no ledger entry and no state change; this is the only path where a caller price is honoured.
- **No receivables posting.** Elevator settlement always passes `'cash'` to `sellSpotLot` (`logistics.ts:868`); `settleDueCollections` in [[lat.md/marketing-channels#Forward contracts and collections]] handles forward receivables, not elevator tickets, so an agent expecting a receivable on this path will not find one.

## How to fix

1. Make `elevatorSettlementCents` accept `SettlementTicketInput` (or delegate to `buildSettlementTicket(input).netCents`) and have `settle_elevator` call it for the posted amount, so one number is both published and live.
2. Change the no-lot branch to `code:'CALCULATOR_ONLY'`/`readOnly:true` semantics with an explicit `noStateMutation:true` flag, or require `lotId` and return `VALIDATION_ERROR` otherwise, so an `OK` cannot be mistaken for settlement.
3. If deferred elevator payment is intended, add a `settlementAccount` argument capped by a published buyer-credit policy instead of hard-coding `'cash'`.

## Evidence

Source-verified: `engine/elevator.ts:246-256,731-758`; `tools/registry/logistics.ts:566-577,868,870-919,923-934,1007-1010`; `engine/markets.ts:419-423,445-484`; caller trace in `public/engine.ts:479`, `public/engine-markets.ts:38` and the four test files listed above. The committed `--seed 1` no-op probe did not post a sale (F-11).
