# Gate 8 — Valued and refused correctly

Live sale, auction, calf/cull quote, donation and collateral must consume the same health,
condition, withdrawal, quarantine and safety truth; a butcher must be able to refuse a
sick or withdrawn cow.

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Authoritative gate | clinical → standstill → quarantine → control zone → withdrawal → deadstock → certificate | `livestockSaleGate` (`livestock-sale-gate.ts:405-692`) | source-verified |
| Codes | `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `CLINICAL_SICK`, … | `LIVESTOCK_SALE_GATE_CODES` (`livestock-sale-gate.ts:67`) | source-verified |
| Live outlet | gate + lot food-safety hold before cash/head moves | `liveHeadSaleGateBlock` (`registry-livestock.ts:2591`) | source-verified |
| Cull quote | class/lateness/price from herd state | `cullQuoteForHerd` (`registry-livestock.ts:2539`) | source-verified |
| Cull value | condition factor 0.6..1.0 | `cullValueCents` (`livestock-breeding.ts:108`) | source-verified |
| Calf/cull grade | weight/condition/welfare/marbling | `calfCullGrade` (`livestock-processing.ts:1041`), `calfPreSaleSaleQuote` (`:1061`) | source-verified |
| Procedure multiplier | same history at every outlet | `livestock-sale-gate.ts:428`, `procedureSaleMultiplier` (`livestock-welfare.ts:234`) | source-verified |
| Auction/settlement | bid spread, commission, yardage | `auctionSale` (`livestock-processing.ts:677`), `cullSettlementCents` (`:589`) | source-verified |

## Verdict

Functional. The gate is a single authority and is consulted before cash or head moves at
the live outlet; caller clear-flags (`withdrawalCleared`, `quarantineCleared`,
`certificateOnFile`) are listed as ignored (`livestock-movements.ts:83`). No bypass
outlet was found that skips the gate.
