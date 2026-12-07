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
