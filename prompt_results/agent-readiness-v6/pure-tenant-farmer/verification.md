# Verification: pure tenant farmer

## What was verified

- Zero-owned-acre opening is the canonical opening: `buildStartingState` seeds only the single starting **leased** parcel (`scenario.ts:579-587`); `CANONICAL_OPENING_ID = 'standard'` (`opening-scenarios.ts:23`, `71-81`).
- Lease tools are registered once: `create_lease` (`leases.ts:348`), `lease_pasture` (`leases.ts:1196`), `settle_crop_share` (`leases.ts:1443`), `give_lease_notice` (`leases.ts:1801`), `terminate_lease` (`leases.ts:1868`), `bid_on_land_auction` (`land-auctions.ts:236`), `request_rent_renegotiation` (`land-auctions.ts:602`).
- Rent settlement has live Night callers: `leaseRentNight` (`obligations-night.ts:333`) from `finance-system.ts:180`; `settleDueCropShare` (`lease-engine.ts:1141`) and `renewLeasesOnNoticeDay` (`lease-engine.ts:1392`) from `lending-night.ts:143-144`.
- NAV values owned land only (`scoring.ts:1225`) and counts remaining fixed/grazing rent (`scoring.ts:1302`).
- `acreageReportKey` (`programs.ts:939`) and `acreageSpotCheck` (`programs.ts:1675`) are consumed by tool/engine callers (`finance.ts:1752`, `fsa.ts:117`).

## What was not verified

- No runtime probe: seed 42 / 365-day terminal state, dispatcher acceptance and balance of the whole tenant loop are **not re-probed**. Source arithmetic can prove an impossibility but not that a dispatcher path succeeds.
- Economic viability (profitability) is not established by one seed or by source reading.
- Full agronomy depth (yields, pests, weather) was out of scope except as the revenue side of the lease equation.

## Search queries used

- `grep PAYABLE_SCHEDULED_KINDS` (src/farmbench, include `*.ts`)
- `grep leaseInstallments|leaseRentNight|leaseRentDueToday|renewLeasesOnNoticeDay|renegotiateLeaseRent|settleDueCropShare`
- `grep LEASE_TERM_LENGTH_DAYS|LEASE_TERM_START_DAY|LEASE_TERM_END_DAY|LEASE_INSTALLMENT_DAYS|leaseRenews|leaseNoticeRequiredDay|missedNoticeRecurrenceDay`
- `grep acreageReportKey|acreageSpotCheck|checkIrrigationFeasibility|assessNavAcrossStates|computeDetailedNav`
- `grep CROP_SHARE_KIND|CROP_SHARE_SETTLEMENT_KIND|crop_share_settlement`
- `grep tenure: 'owned'|tenure: 'leased'|parcels:|starting_lease` (scenario.ts)
- `grep settleLeaseAuction|leaseAuction|bid_on_land_auction|get_land_auctions`
- `grep buildOpeningState|resolveRunConfig|standard diversified|openingScenario`

## Evidence summary

| Claim | Evidence class |
| --- | --- |
| Opening is lease-only | source-verified (`scenario.ts:579-587`) |
| Rent/settlement/renewal have Night callers | source-verified (`lending-night.ts:143-144`, `finance-system.ts:180`) |
| NAV omits flex/crop-share rent | source-verified (`scoring.ts:1240-1295`) |
| F20-01 does not reproduce | source-verified (`obligations-night.ts:56`, `lease-engine.ts:1097`) |
| Persona profitability | not established |

## Fixed setup

Seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime: not re-probed.
