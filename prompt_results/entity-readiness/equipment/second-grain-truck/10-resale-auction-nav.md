# Stage 10 — Resale, auction and NAV value

## Status

**Partially functional.** Selling and auctioning the second truck work,
post once, honour the lien gate, and are per-unit. The used acquisition mark
mismatch (SGT-F-04) and the 4%/yr vs 5%/yr age-curve description drift
(SGT-F-10) are the relevant caveats.

## Evidence matrix

| Requirement | Public tool / action | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| `sell_machine` on the second ID | `sell_machine` (`machineId`, price labels ignored) | `machinery`; phase `M/A/E`; rejects leased, bound, herd-referenced, hygiene-blocked, lien-blocked | `machineryToolEntries#sell_machine` | gross = `machineSaleQuoteCents` → `realisticResaleValueCents`; settlement = `auctionSettlement(gross)` (3% + 15,000¢); posts cash, `equipment`, gain/loss; `sellMachine` removes the row and detaches attachment/header references; closes open auction listings | — | `machineId` removed; first truck untouched; invariants | response `proceedsCents`, `grossCents`, `commissionCents`, `transportCents`, `bookValueCents`, `gainCents`/`lossCents`, `ignoredArgs` | `cash` + `equipment` + `other_income`/`equipment_disposal_loss` once | `tools/registry/machinery.ts#sell_machine`, `engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` (source-verified) |
| `list_machine_auction` | `list_machine_auction` (`machineId`, optional reserve) | `machinery`; phase `M/A/E`; rejects leased, bound, herd, lien, duplicate open listing | `auctionToolEntries#list_machine_auction` | persists `machineAuctions` row (`open`) with reserve; no ledger on listing | — | listing state; invariants unique listing ids | listing visible in status/observation | none | `tools/registry/machinery-auction.ts#list_machine_auction` (source-verified) |
| `settle_machine_auction` | `settle_machine_auction` (`listingId`) | open listing only; `AUCTION_CLOSED`, `NEEDS_RELIST`, `UNKNOWN_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE` | `auctionToolEntries#settle_machine_auction` | hammer = `machineryAuctionQuoteFor` (book × condition × hours × age × ±10% noise, capped at NAV mark); reserve checked on gross; success: `auctionSettlement` net (3% + 15,000), posts cash/equipment gain/loss, removes machine, marks listing sold; failure: flat 7,500¢ fee posted once, listing `not_sold` | — | `machineAuctions[].status`, `realisedPriceCents`, `relistCostCents` | `MACHINE_AUCTION_SOLD` notice; result `grossCents`/`netCents` | cash proceeds once; failed-sale 7,500¢ once | `tools/registry/machinery-auction.ts#settle_machine_auction`, `engine/machinery.ts#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionSettlement` (source-verified) |
| `relist_machine_auction` | `relist_machine_auction` (`listingId`, optional new reserve) | only `not_sold` listing; rejects leased/lien/in-use | `auctionToolEntries#relist_machine_auction` | reopens listing as `relisted`; does not charge the failed-sale fee again | — | listing state updated | result `relistCostCents` | no second charge; `AUCTION_RELIST_COST_CENTS` 7,500 was paid at failed settlement | `tools/registry/machinery-auction.ts#relist_machine_auction` (source-verified) |
| 3% commission + 15,000¢ transport | any sale/auction success | `AUCTION_COMMISSION_RATE = 0.03`, `AUCTION_TRANSPORT_CENTS = 15_000` | — | `auctionSettlement` | — | — | response lines | net = gross − 3% − 15,000 (floored 0) | `engine/machinery.ts#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`, `#auctionSettlement` (source-verified) |
| ±10% market noise | auction only | `AUCTION_MARKET_NOISE_PCT = 0.1`; seeded `machinery.auction` stream keyed by year/day/machineId | — | `auctionRealisedGrossCents` draws noise, gross = valuation × (1 + noise) | — | deterministic per machine/date | result `noisePct` | changes sale proceeds | `engine/machinery.ts#auctionRealisedGrossCents` (source-verified) |
| Age depreciation ~4%/yr floor 0.4 | — | **live** `appraisalResaleCents`: wear `min(0.6, hours/5000)`, aging `min(0.4, ageYears×0.05)`, 25% haircut; legacy `AUCTION_AGE_DEPRECIATION_PER_YEAR=0.04` unused by the hammer | — | valuation path | — | — | — | — | `engine/transaction-friction.ts#appraisalResaleCents` (source-verified) — SGT-F-10 |
| Lien-release gate | all sale outlets | `lienSaleGuard(programsState.applications, machineId|equipmentId)` → `SALE_REQUIRES_LIEN_RELEASE` with `release_lien`/`pay_off_lien` | sell/list/settle/relist | refuses before any state change | — | no sale | specific code + enabling tool | none | `tools/registry/machinery.ts#sell_machine`, `engine/lender.ts#lienSaleGuard` (source-verified) |
| Cash, NAV post once; first truck untouched | — | sale removes only the named `machineId`; first truck's row and resale remain | handler | `sellMachine` filters exact id; `detachSoldMachine` clears references to the sold id on survivors | — | per-machine state; invariants | — | once per sale; NAV machinery loses only sold truck | `engine/equipment-acquisition.ts#sellMachine`, `engine/scoring.ts#scoreFarmRun` (source-verified) |

## Derived arithmetic (used path)

- Used purchase 2,362,500¢ → `realisticResaleValueCents` 978,750¢; immediate
  sale via `sell_machine` nets `978,750 − 29,363 − 15,000 = 934,387¢`.
- Auction hammer at 978,750 ±10% → 880,875..1,076,625¢ gross; net after 3% +
  15,000 → 839,449..1,029,326¢.
- Age curve note: current `appraisalResaleCents` ages 5%/yr (capped 40%),
  not the prompt/legacy doc's 4%/yr.

## Findings

- **SGT-F-04 (Medium):** the used purchase's NAV/resale mark is far below the
  paid price.
- **SGT-F-10 (Low):** auction age-curve documentation/prompt drift (5%/yr live
  vs 4%/yr legacy constant).

## Assessment

Resale, auction, relist, lien gate and NAV removal are wired per truck and
single-post. The used-acquisition valuation seam is the main economic weakness.
