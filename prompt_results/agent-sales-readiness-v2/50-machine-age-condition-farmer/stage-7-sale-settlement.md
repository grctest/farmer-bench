# Stage 7 — Sale settlement

Both sale paths use engine-derived quotes with no caller price. The direct sale applies the age/hours helpers; the auction applies the 4%/year age factor. Neither lets the caller override the price.

## What works

- `sell_machine` (`src/farmbench/tools/registry/machinery.ts:511-630`) prices from `machineSaleQuoteCents(machine)` (`:550`), nets via `auctionSettlement` (`:551`), posts balanced cash/equipment/gain/loss (`:553-606`), removes the asset (`:608-610`) and echoes gross, commission, transport, book, basis, condition-applied value, age and gain/loss (`:614-629`).
- `settle_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:115-317`) uses `auctionRealisedGrossCents` with `fullConditionValueCents` book (`:179-188`), gates on reserve (`:189-222`), posts and removes the machine (`:224-295`).
- Caller-price safety: `input-schema-fallbacks.json#tools.sell_machine` has no price key; `#tools.list_machine_auction` has only a reserve; handlers read no price argument. [[lat.md/tool-domains#Schema fallbacks]]
- Work-order binding (`MACHINE_IN_USE`) blocks the direct sale (`tools/registry/machinery.ts:541-546`) and auction listing (`machinery-auction.ts:51-53`); a lien guard is called but inert (`lender.ts:482-496`).

## What is broken or missing for an AI agent

- **Sale quote ≠ NAV mark** (Stage 6): the engine quote applies wear/age/haircut that NAV omits, so a successful sale can reduce cash by less than the NAV drop or vice versa.
- **Two age curves** (Stage 3) mean a machine's value depends on which button the agent presses.
- No `navDeltaCents`, `ignoredArgs` or counterparty standing delta in either result; no buyer-standing effect from machine sales.

## How to fix

- Unify the age/wear curve across both paths and publish the chosen basis in result data and NAV.
- Add `navDeltaCents` and a documented standing policy for machinery trades.

## Evidence

Source-verified: `tools/registry/machinery.ts:511-630`; `machinery-auction.ts:115-317`; `input-schema-fallbacks.json#tools.sell_machine`, `#tools.list_machine_auction`; `lender.ts:482-496`. Runtime probe unavailable (F-08).
