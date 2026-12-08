# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Verified (source-verified)

- Named engine symbols exist at their current owners: `parcel-transfers.ts` (`parcelClosingCostsCents:85`, `parcelCapitalGainCents:94`, `parcelSaleQuoteCents:138`, `flexLeaseRentWithTriggerCents:160`, `cropShareFiftyFiftyCents:187`, `grazingLeaseCents:228`), `lease-engine.ts` (`createLeaseAgreement:236`, `settleDueCropShare:1141`), `lease-shared.ts` (`leaseNoticeRequiredDay:20`, `missedNoticeRecurrenceDay:25`), `credit.ts`, `finance.ts`, `lender.ts`, `water-rights.ts`, `tile-drainage.ts`, `infrastructure-assets.ts`, `equipment-acquisition.ts`, `contractor-capacity.ts`, `automation-assets.ts`, `power-system.ts`, `scheduler/capacity.ts`, `scoring.ts`, `state/invariants.ts`, `observe.ts`, `ledger.ts`.
- Public registry entries exist for the stage tools (`leases.ts`, `land-auctions.ts`, `water.ts`, `machinery.ts`, `field-work.ts`, `finance-credit.ts`).
- Duplicate rent-renegotiation registration: `community.ts:1626` + `land-auctions.ts:602`.

## Not verified

- No dispatcher run, no 365-day reconciliation, no bankruptcy/recovery execution, no proof that capital pays back within one season. Economic viability is unknown.
- Per-tool runtime success across all ~50 stage tools was not individually re-probed.

## Queries used

- `rg "export function (parcelClosingCostsCents|...|postLedgerEntry)" src/farmbench` (symbol existence sweep).
- `rg "negotiate_lease|request_rent_renegotiation" src/farmbench`
- `rg "name: '(create_lease|lease_pasture|get_lease_status|settle_crop_share|give_lease_notice|terminate_lease|buy_land|sell_land|bid_on_land_auction|get_land_auctions|buy_water_right|install_tile|buy_machine|lease_machine|hire_contractor)'" src/farmbench/tools/registry`

## Evidence summary

| Claim | Evidence |
|---|---|
| Engine-owned lease/sale prices | source-verified `parcel-transfers.ts:85-228` |
| Single NAV authority | source-verified `scoring.ts#computeDetailedNav` |
| Duplicate rent renegotiation | source-verified `community.ts:1626`, `land-auctions.ts:602` |
| Misleading lease source label | source-verified `leases.ts:439-447` |

## Enhancement pass

Re-verified against current source on this pass (no runtime; fixed setup seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed):

- F11-01: both rent-renegotiation entries still exist (`community.ts:1626`, `land-auctions.ts:602`), both append to `state.landAuctions.renegotiations`, ids diverge (`RENEG-COMMUNITY-...` `:1677`, `RENEG-...` `:671`), no pending-duplicate guard, and `decide_rent_renegotiation` (`:708-786`) decides either. One citation corrected: `registry.ts:324` aliases only `request_rent_renegotiation`.
- F11-02: `create_lease` still prices from the catalog (`leases.ts:395-398`) and passes `source: 'negotiated'` (`:446`); `settle_negotiated_lease` (`:497-646`) is the session-based path.
- NEW-01: `buy_land` financed posts `term_loan` (`leases.ts:875-883`) with no `finance.termLoans` record (only `parcel.mortgageBalanceCents` at `:904`); the invariant at `invariants.ts:1158-1166` is checked after every mutating tool call (`dispatcher.ts:1518-1534`); `sell_land` removes the parcel without retiring any loan (`:1161-1166`). Same root cause as canonical HP-01 (`entity-readiness/land/home-place-40`), HQ-01/RB-01.
- Symbol sweep re-confirmed at their cited lines: `parcel-transfers.ts:85/94/138/160/187/228`, `lease-engine.ts:236/678/1141`, `lease-shared.ts:20/25`, `credit.ts:259/769`, `finance.ts:273/413/596`, `lender.ts:308/815/972`, `water-rights.ts:222/640/959/991`, `tile-drainage.ts:161/591`, `infrastructure-assets.ts:1216/3093`, `power-system.ts:342/456`, `equipment-acquisition.ts:53/83/107`, `contractor-capacity.ts:354/456`, `automation-assets.ts:146/462`, `scheduler/capacity.ts:326`, `scoring.ts:1028/1647`, `observe.ts:2931`, `ledger.ts:147`, `land-auctions.ts:123/236`, `machinery.ts:820/1653`, `hire-contractor.ts:193`.

Could not re-verify: 365-day runtime behaviour, actual payback of land/water/machinery capital, auction outcome sequencing under a live agent (no dispatcher probe authorized).

Queries used: reads of `leases.ts`, `community.ts`, `land-auctions.ts`, `lender.ts`, `parcel-transfers.ts`, `state/invariants.ts`, `runner/dispatcher.ts`; greps for `negotiate_lease|request_rent_renegotiation`, `catalogLeaseRentPerAcreCents`, `mortgageBalanceCents`, `export function (parcelClosingCostsCents|...|grazingLeaseCents)`, and the registry symbol names above.

Evidence-class summary: all enhancement claims are **source-verified** (file:line). None are runtime-probed or committed-artifact. The economic result remains not established.
