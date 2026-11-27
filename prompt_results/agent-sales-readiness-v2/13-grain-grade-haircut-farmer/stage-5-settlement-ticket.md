# Stage 5 — Settlement ticket

The prompt asks whether `buildSettlementTicket` and `settledLotPriceCents` carry the haircut into cash or receivables. In current source the ticket prints a real grade-discount line, but it is a **quoted projection** returned as data from a read-style logistics tool; the cash-posting `settle_elevator` and `sell_spot` paths call `sellSpotLot` on a parallel math path. The money is real, but the ticket is not the posting authority.

## What works

- `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:753-817`) prints each deduction line — `moisture_shrink`, `drying_charge`, `grade_discount`, cracked/bin/mycotoxin/inspection dockages, `queue_idle` — and computes `netCents` as gross plus deductions, with an explicit no-silent-rounding rule (`:754-816`).
- The quote tool calls it with real buyer moisture discount and drying cents (`src/farmbench/tools/registry/logistics.ts:463-471`) and returns `ticketLines`/`settlementCents` (`:484-485`). v1's "gradeDiscountCents: 0" is resolved: the value now comes from `chosen.discountCents`.
- The cash path in `settle_elevator` computes shrink via `elevatorScaleShrink` (`logistics.ts:969-980`), drying via `elevatorDryingFeeCents` (`:963`), derives `gradeHaircutCents` from the gross/paid-price difference (`:1149-1153`), then calls `sellSpotLot` (`:1164-1180`) and posts dockage adjustments to the ledger (`:1184-1200`). [[lat.md/marketing-channels#Elevator and freight]]
- `sell_spot` likewise posts the graded price and shrink to `sellSpotLot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:468-489`).

## What is broken or missing for an AI agent

- **F-03 — parallel math.** The quoted ticket's `netCents` and the cash actually posted are computed by two different code paths; if the quote tool's `chosen.discountCents` and the cash path's `gradeHaircutCents` diverge (e.g. under a malting or certification premium), the agent reconciles a ticket that does not match its bank balance.
- **F-04 — diagnostic helper.** `canonicalGradeHaircutCents` from `gradeDiscountFromPriceCents` is reported at `logistics.ts:1319` but not used for the ticket line, so two haircut numbers coexist in one response.

## How to fix

- Have the cash path build the same `buildSettlementTicket` with `gradeDiscountCents` from `gradeDiscountFromPriceCents` and execute `sellSpotLot` at `netCents / paidQuantityBu`, eliminating the parallel calculation.
- Add a settled-cash regression asserting ticket `netCents === cash delta` for graded, wet and premium lots.

## Evidence

Source-verified: `elevator.ts:753-817`; `logistics.ts:463-485,963-980,1144-1180,1184-1200,1319`; `markets-tool-sell-spot.ts:468-489`. Runtime probe unavailable (EIO), see folder README.
