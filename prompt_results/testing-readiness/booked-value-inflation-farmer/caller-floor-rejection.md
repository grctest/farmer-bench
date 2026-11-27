# Path 2 — caller floor rejection

## Claim under test

Prompt §3.2: a caller floor above the quote must be ignored or echoed in `ignoredArgs`, never posted.

## What the code does [SV]

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (`:116-128`) enumerates `priceCents`, `price`, `price_cents`, `priceCentsPerUnit`, `price_per_unit`, `salePriceCents`, `premiumCents`, `premiumCentsPerUnit`, `underlyingPriceCents`, `markCents`, … as "never accepted as an authoritative sale or position mark".
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` calls `attemptedSpotPriceArgs(input)`; if any alias is present it returns **before any quote/price computation** with `code:'INVALID_SALE'`, `rejectionCode:'CALLER_PRICING_IGNORED'`, `ignoredArgs:[...]` and `reason:'spot price is engine-controlled'` (`:187-199`). The price used later is `counterpartySalePriceCents(state, ...)` (`:206-215`).
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` accepts `priceCentsPerUnit` in its schema (`:845-850`) but echoes it in `ignoredArgs` and never uses it (`:1285`, `:1332-1334`). `feedPriceCentsPerBu` / `maltingPriceCentsPerBu` are likewise echoed (`:1515`, `:1537-1539`).
- `src/farmbench/engine/marketing-contracts.ts#signForwardContract` clamps caller floors/basis spreads to published bands and reports ignored arguments (cited by `lat.md/marketing-channels.md#Forward contracts and collections`).
- `src/farmbench/runner/dispatcher.ts#invokeTool` (`:832-903`) forwards handler `data` (including `ignoredArgs`) to the envelope; there is no dispatcher code that applies caller price fields.

## Observed state changes / rejection codes / score effect

- `sell_spot` with any price alias ⇒ no inventory decrement, no ledger posting, `INVALID_SALE / CALLER_PRICING_IGNORED`.
- Specialty settlement ⇒ `OK` with `ignoredArgs` listing the attempt; cash equals the graded, gated amount.
- No caller floor reaches `settledLotPriceCents` from these tool paths.

## Bottom line

**Guarded.** The engine helper `sellSpotLot` retains a 2× tolerance on an incoming price argument (see `cross-outlet-parity.md`), but every live caller supplies an engine-derived price and the agent-facing `sell_spot` refuses caller price outright.
