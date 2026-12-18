# Stage 3 — Pricing and settlement math

Verdict: **Fully functional** with one Low schema-drift caveat (F-04). All values are state-derived, integer-cent, bounded, and every enumerated sale outlet refuses a pledged lot with `SALE_REQUIRES_LIEN_RELEASE`.

Persona: seed `1`, standard ruleset/opening, 365 days. Evidence: source-verified.

## What the design says

`lat.md/finance.md#Lender covenants and collateral`: `recordCollateralPledge`/`recordLienRelease`/`lienSaleGuard` govern pledged assets; `lat.md/catalog.md` says the guard is "called from every sale outlet (grain, livestock, machinery, structures, leases, auctions, and diversification)". `lat.md/finance.md#Final finance parity pass`: aliases `record_collateral_pledge`/`record_lien_release` forward to canonical tools.

## Complete trace

- Public tools/actions + schemas: `pledge_collateral`, `release_lien`, `pay_off_lien`, `record_warehouse_receipt`, aliases `record_collateral_pledge`/`record_lien_release`; sale tools `sell_spot`, `sell_direct`, `sell_product`, `settle_elevator`, `sell_structure`, `sell_machine`, auction list/settle, specialty delivery, contract delivery, power export, bulk-lot/fish/forage sales, lease/parcel sale. Finance aliases admitted by `input-schema-fallbacks.ts#CROSS_CUTTING_HANDLER_ARG_KEYS:124` (`loanId`/`loan_id`, `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `consent`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay`) merged via `#TOOL_ARG_KEYS_BY_NAME:297` and `#fallbackArgKeysFor:1401`.
- Registration/availability: `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) throws on duplicate names at construction; aliases are distinct names forwarding to one handler (`finance-credit.ts#creditAliasInvoke:98`) — no shadow registration.
- Handler/engine math:
  - `lender.ts#lienSaleGuard:844` → `#lienSaleDecision:856` → `#pledgedSaleAllowed:945` returns `{ allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason:'lender is co-payee on pledged proceeds', enablingTool }` where `enablingTool` is `release_lien` once `#hasLienPayoff:689` is posted, else `pay_off_lien`.
  - `lender.ts#lienSaleStatusForLot:893` derives `pledged`/`payoffReady`/`releaseRequired`/`saleBlocked`/`code` from the same decision, so lot badge and refusal cannot disagree.
  - `lender.ts#fishLienSaleGuard:924` checks every `fish` lot rather than a caller id.
  - `pay_off_lien` (`finance-credit.ts:1042`) prices from `accountBalanceCents(state.ledger, 'operating_loan')`, checks `cashCents >= payoffCents` (`1066`), posts a balanced debit `operating_loan`/credit `cash` (`1083–1099`), calls `syncDebt` (`1100`), and stamps `recordLienPayoff` (`1110`) — integer cents, once per id (`1028`).
  - `release_lien` requires a pledge (`916`) and a posted payoff (`930`), then `recordLienRelease` (`943`), which also clears the collateral-sale marker (`lender.ts:807–811`). Idempotent release returns cleared markers (`812–814`).
  - `guaranteePricingCents` (`lender.ts:1344`) validates safe-integer amount, `(0,1]` share and finite non-negative rate; fee = `round(guaranteedCents * 150 / 10000)`.
  - `credit.ts#creditRateBps`, `#pledgedCollateralValueCents:962`, `#pledgedCollateralHeadroomCents:992` bound rates/headroom; no caller price reaches settlement (`collateralValueCents` echoed as ignored at `finance-credit.ts:800–807`).
- Scheduler/Night: not part of pricing; payoff is synchronous, no work order needed.
- Persisted state/invariants: `profit`/`loss` postings balanced through `ledger.ts#postLedgerEntry:150` and `finance.cashCents` reconciled from `accountBalanceCents`; `assertStateInvariants` (`invariants.ts:127`) checks ledger cash equals `finance.cashCents`.
- Observation/ledger/NAV: `get_lender_status` publishes `payoffReadyIds`, `releasedLienIds`, `pledgedCollateral.valueCents` (`finance.ts:1650–1763`); `observe-alerts.ts:4435` maps `SALE_REQUIRES_LIEN_RELEASE → release_lien`. `credit.ts#pledgedCollateralValueCents` skips released ids, so released collateral stops padding headroom.
- Idempotency: `recordCollateralPledge` (`637`) and `recordLienPayoff` (`697`) are no-ops when already recorded; `pay_off_lien` returns `alreadyPaid: true` with `payoffCents: 0` on repeat (`1028–1037`); a duplicate settlement cannot post twice.

## Sale-outlet enumeration (source-verified, ≥17)

Direct `lienSaleGuard` call sites (each refuses with `SALE_REQUIRES_LIEN_RELEASE`):

| # | File:line | Outlet |
|---|---|---|
| 1 | `tools/registry/markets.ts:208` | shared lot-sale guard (product/lot paths) |
| 2 | `tools/registry/markets.ts:764` | `sell_spot` family |
| 3 | `tools/registry/markets.ts:1006` | `sell_product` |
| 4 | `tools/registry/markets-tool-sell-spot.ts:233` | `sell_spot` tool |
| 5 | `tools/registry/markets-specialty.ts:947` | specialty delivery |
| 6 | `tools/registry/machinery.ts:1489` | `sell_machine` |
| 7 | `tools/registry/machinery-auction.ts:192` | auction list |
| 8 | `tools/registry/machinery-auction.ts:456` | auction settle |
| 9 | `tools/registry/structures.ts:230` | `sell_structure` |
| 10 | `tools/registry/leases.ts:1059` | land/lease sale |
| 11 | `tools/registry/manure.ts:90` | `sell_bulk_lot` |
| 12 | `tools/registry/diversification.ts:88` | power export / energy sites |
| 13 | `engine/market-system.ts:1561` | limit-order/processing settlement |
| 14 | `engine/marketing-contracts.ts:1187` | forward contract delivery |
| 15 | `engine/perennial-blocks.ts:1182` | perennial lot sale |
| 16 | `engine/perennial-blocks.ts:1353` | perennial harvest sale |

Via `lienSaleStatusForLot` (same decision): `tools/registry/logistics.ts:1484` (elevator), `tools/registry/market-channels.ts:715,766,818,1010` (direct/donation/forced-sale/finished-good). Via `fishLienSaleGuard`: `tools/registry/crop-animal-expansion.ts:672`, `engine/animal-enterprises.ts:1559` (fish ponds).

Representative refusals return `state` unchanged (e.g. `structures.ts:235–243`, `machinery.ts:1494–1502`, `market-channels.ts#pledgedLotRefusal:766/818`). No refusal writes a covenant marker (prior LIEN-A resolved); no new mint path found (LIEN-03 informational caveat preserved).

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Guard returns `SALE_REQUIRES_LIEN_RELEASE` at every enumerated outlet | 16 direct + 6 status/fish call sites above | source-verified | pass |
| Decision/code/enabling tool derived once | `lender.ts#lienSaleDecision:856`, `#pledgedSaleAllowed:945` | source-verified | pass |
| Payoff from ledger truth, balanced, cash-checked, once-only | `finance-credit.ts:1042–1121` | source-verified | pass |
| Release requires pledge + payoff; clears marker; idempotent | `finance-credit.ts:916–991`, `lender.ts#recordLienRelease:794` | source-verified | pass |
| Caller value/rate keys ignored or bounded | `finance-credit.ts:800–807`; `lender.ts#guaranteePricingCents:1344` | source-verified | pass |
| Aliases are registered and forward to canonical handlers | `finance-credit.ts#creditAliasInvoke:98`, `:1409`, `:1421` | source-verified | pass |
| Alias names have explicit per-tool fallback keys | `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:297` (no entry) | source-verified | **F-04 (Low)** |

## Findings in this stage

- **F-04 (Low)** — `record_collateral_pledge`/`record_lien_release` lack explicit entries in `TOOL_ARG_KEYS_BY_NAME`; they still admit `collateralId`/`collateral_id` only because those keys sit in `V3_HANDLER_ARG_KEYS` merged into `COMMON_TOOL_ARG_KEYS`. A future narrowing would silently drop the alias argument surface. Fix and regressions in `findings-and-fixes.md`.
