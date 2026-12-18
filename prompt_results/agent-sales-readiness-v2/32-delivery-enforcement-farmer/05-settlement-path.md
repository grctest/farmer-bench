# Stage 5 - Settlement path

Question: does cash or a receivable post only at the delivered ticket, not at the offer?

**Verdict: YES FOR CASH TIMING, NO FOR SINGLE AUTHORITY.** No quote or offer posts cash; every sale either refuses before the ledger or settles a consumed lot. But a delivered lot has two settlement paths that pay different amounts for the same grain: `settle_elevator` is **not** the only settlement path when enforcement is on, because `sell_spot` also settles lots already in elevator storage.

## What works

- **source-verified** The `DELIVERY_REQUIRED` refusal returns the unchanged state and writes no ledger entry (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:342-360`).
- **source-verified** Cash posts only through `sellSpotLot` in `sell_spot` (`markets-tool-sell-spot.ts:757-785`; `src/farmbench/engine/markets.ts:932-1168`) or through the elevator ticket in `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1923-2035`).
- **source-verified** Caller prices are refused or echoed: `sell_spot` rejects `priceCents`, `price`, `valueCents`, `premiumCents` and the rest of `IGNORED_SALE_PRICE_ARGS` with `INVALID_SALE/CALLER_PRICING_IGNORED` (`src/farmbench/engine/markets.ts:215-236`; `markets-tool-sell-spot.ts:249-261`); `settle_elevator` echoes `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu` in `ignoredArgs` (`logistics.ts:2108-2113`).
- **source-verified** `settle_elevator` reconciles the built ticket against cash actually posted and fails closed with `SETTLEMENT_RECONCILIATION_FAILED` (`logistics.ts:2001-2026`).
- **source-verified** The settlement replay key is state-derived (`src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `:1209-1235`), and a retry returns `ALREADY_SETTLED` (`logistics.ts:1433-1465`).
- **runtime-probed** `sell_spot {priceCents: 9999}` -> `INVALID_SALE {rejectionCode:'CALLER_PRICING_IGNORED', ignoredArgs:['priceCents']}`; `settle_elevator {priceCentsPerBu:1, basisCentsPerBu:5}` -> `OK`, `ignoredArgs:['priceCentsPerBu','basisCentsPerBu']`.
- **source-verified** Spot and elevator spot sales are cash sales; no receivable is created on this slice (`sellSpotLot`'s `settlementAccount` defaults to `'cash'`, `markets.ts:942`). Receivables belong to forward/deferred contracts, which the persona does not use.

## What is broken or missing

- **runtime-probed** Identical delivered 10 bu corn lots, same day, two tools:
  - `sell_spot` -> `OK`, net 4,589c
  - `settle_elevator` -> `OK`, net 4,600c
  A wet sample lot (20% moisture) diverged more: `sell_spot` 2,694c vs `settle_elevator` 3,246c (552c), with drying fees 300 vs 400.
  `sell_spot` settles through `sellSpotLot` plus tool-layer friction (`spotSaleFrictionCents`, `markets-tool-sell-spot.ts:790-825`), while `settle_elevator` builds a full inspection/drying/shrink ticket (`logistics.ts:1923-2001`). Both are reachable in the same phase window for a lot in elevator storage.
- **source-verified** `sell_spot` on a delivered lot does not run the elevator inspection reveal, bin-mixing regrade, malting ticket lines or ticket reconciliation that `settle_elevator` does; `settle_elevator` does not apply the spot friction. There is no documented rule saying which tool an agent should use for a delivered lot.
- **source-verified** `settle_elevator`'s `quantityBu` defaults to the whole lot (`logistics.ts:1607-1610`), so a partial-sale attempt that omits it sells everything - an agent hazard not warned in the description.

## Docs anchors

`lat.md/marketing-channels.md:77` (the live elevator settlement path builds the ticket; `elevatorSettlementCents` is advisory), `lat.md/finance.md:51` (the one lien-aware sale gate), `lat.md/compliance-trade.md:7` (sale paths re-check safety evidence before booking cash).

## Fix

Route every delivered-lot sale through one settlement helper (the elevator ticket) or make `sell_spot` delegate to `settle_elevator` once the lot is at the elevator. If the friction difference is intentional, publish it and include it in the ticket. Require `quantityBu` explicitly (or report the defaulted quantity prominently) in `settle_elevator`.
