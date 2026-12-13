# Verification - land-and-capital expansion farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days.

## Probed?

No. No dispatcher probe was authorized; runtime behavior is **not re-probed**. No full test suite, check chain or live model provider was run. Claims are **source-verified**.

## Verified (source-verified)

- Discovery tools project persisted credit, obligations, NAV, auctions, water, infrastructure and power.
- Credit underwriting, caller rating rejection, caps, disbursement, interest and debt sync (`src/farmbench/engine/credit.ts#creditDecision`, `#creditRateBps`; `src/farmbench/engine/finance.ts`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`).
- Collateral pledge/payoff/release and the lien sale guard (`src/farmbench/engine/lender.ts#recordCollateralPledge`, `#recordLienPayoff`, `#recordLienRelease`, `#lienSaleGuard`; `src/farmbench/tools/registry/finance-credit.ts`).
- Land purchase/sale quotes, closing costs, capital gain and duplicate-ownership guards (`src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`, `#parcelCapitalGainCents`, `#parcelSaleQuoteCents`; `src/farmbench/tools/registry/leases.ts`; `src/farmbench/tools/registry/land-auctions.ts`).
- Lease creation, flex/share/grazing pricing, notices, renewals and Night rent (`src/farmbench/engine/lease-engine.ts`; `src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`, `#cropShareFiftyFiftyCents`, `#grazingLeaseCents`; `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay`, `#leaseRenews`; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`).
- Water rights, drainage, infrastructure Night failures and field blocks (`src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/tile-drainage.ts`, `src/farmbench/engine/infrastructure-assets.ts`).
- Machinery, contractor, automation and power paths (`src/farmbench/engine/equipment-acquisition.ts`, `src/farmbench/engine/contractor-capacity.ts#bookContractor`, `src/farmbench/engine/automation-assets.ts`, `src/farmbench/engine/power-system.ts`).
- Fixed finance Night order and NAV single authority (`src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun`).

## Not verified

- Any runtime auction, lease, rent, tax, interest, burst, repair or NAV result.
- Whether a fixed-seed 365-day expansion reaches terminal state without harness faults.
- Economic viability/payback of land, water or machinery within one season.

## Queries used

- `grep "request_rent_renegotiation|negotiate_lease"` across tools/engine.
- `grep "name: '"` in `leases.ts` and `land-auctions.ts`.
- `grep "creditDecision|rating"` in `finance-credit.ts`.
- `grep "renegotiateLeaseRent|decideRentRenegotiationForState"` in `lease-engine.ts`.
- `grep "ALREADY_HELD"` in land acquisition handlers.
- Direct reads of the cited files.

## Environment limitations

None. No Input/output error was encountered.
