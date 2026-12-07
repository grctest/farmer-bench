# Gate 8 — Valued and refused correctly

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action | `sell_machine`, auction tools |
| Engine symbols | `[[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]]`, `[[src/farmbench/engine/machinery.ts#realisticResaleValueCents]]`, `[[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]]`, `[[src/farmbench/engine/machinery.ts#auctionMeetsReserve]]`, `[[src/farmbench/engine/machinery.ts#auctionSettlement]]` |
| Persisted state | condition, engineHours, acquisitionYearIndex/Day, leased flag |
| Ledger/NAV | auction commission 3% + 15,000c transport; net proceeds; `computeNav` uses the same resale basis. |
| Evidence class | source-verified (valuation helpers) / unverified (buyer refusal, collateral) |

## Assessment

Partially verified. Sale pricing derives from persisted condition, hours and age,
with a seeded market-noise draw and a reserve check, so a worn machine cannot
realise book (`machinery.ts:1822-1918`). Leased machines are worth zero in the
resale basis (`realisticResaleValueCents`, `machinery.ts:565-580`).

I found no dedicated buyer-refusal gate for machinery beyond reserve failure;
contamination/safety refusal on machine sale is **unverified** in this pass. The
prompt's "buyer refusal" requirement is therefore not confirmed as implemented.
