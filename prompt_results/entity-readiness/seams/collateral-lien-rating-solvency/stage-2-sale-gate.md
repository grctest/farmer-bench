# Stage 2 - Sale gate

Verdict: **fully functional** (source-verified call-site coverage).

`lienSaleGuard` refuses a pledged asset without a recorded lien release and
names `pay_off_lien` as the enabling tool.

## Evidence matrix

| Item | Value |
| --- | --- |
| Engine authority | `lienSaleGuard` `src/farmbench/engine/lender.ts:815` |
| Decision | `pledgedSaleAllowed` `lender.ts:855` -> `SALE_REQUIRES_LIEN_RELEASE` |
| Enabling tool | `pay_off_lien` (`lender.ts:824`) |
| Release authority | `recordLienRelease` `lender.ts:767` via `release_lien` (`finance-credit.ts:863`) |
| Payoff authority | `recordLienPayoff`/`hasLienPayoff` `lender.ts:692-706` via `pay_off_lien` (`finance-credit.ts:955`) |
| Sale call sites | `structures.ts:176`, `machinery.ts:1471`, `machinery-auction.ts:177,412`, `logistics.ts:1448`, `leases.ts:1008`, `markets-tool-sell-spot.ts:231`, `market-channels.ts:742`, `markets-specialty.ts:951`, `manure.ts:86`, `markets.ts:176,695,929`, `diversification.ts:89`, `perennial-blocks.ts:1058`, `marketing-contracts.ts:1129`, `market-system.ts:1425` |
| Specialized guard | `fishLienSaleGuard` `lender.ts:834` derives lots from inventory, ignoring a caller lot id |
| Evidence class | source-verified |

## Trace

- Guarded outlets include spot, market channels, specialty, manure, machinery
  (direct and auction), structures, leases, logistics, perennial blocks,
  marketing contracts and the Night limit-fill path.
- The power-export path checks the pledge against `power_export` and every
  converted energy-site id (`diversification.ts:89`, documented in
  `enterprise-economics.md`).
- `release_lien` requires a pledge and a payoff artifact; it cannot be used to
  launder a sale (`finance-credit.ts:880-899`).

Caveat: coverage is verified from the rg call-site list, not from an exhaustive
enumeration of every sale alias; a newly added outlet that forgets the guard
would not be caught here.
