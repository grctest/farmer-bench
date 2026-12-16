# Findings and fixes - land expansion / leasing farmer

Prior-audit notes are historical leads; each was re-checked against current source.

## LAND-02 - Rent renegotiation is self-approved with a caller-shaped rent (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` (999-1072) takes `requestedAnnualRentCents` from the caller and returns `accepted: true` whenever it is between `minimumAnnualRentCents` (0.9x fair) and `maximumAnnualRentCents` (1.1x fair), with `newAnnualRentCents` equal to the request (or the maximum). The `request_rent_renegotiation` handler in `src/farmbench/tools/registry/land-auctions.ts` builds `proposedRentCents` from a caller `discountPct`, and `decide_rent_renegotiation` then records the accepted figure.
- **Why:** the landlord has no independent refusal and the agent chooses both the request and the accepted number, so the lease rent is effectively caller-set inside a ±10% band.
- **Fix:** derive the requested rent from a seeded landlord reservation (standing, commodity cycle, current rent) and let the decision be a seeded accept/counter/refuse; ignore caller rent except as an offer that can be refused.
- **Positive regression:** a below-fair offer is refused or countered, not accepted.
- **Negative regression:** an at-fair offer is accepted and the Night rent installment reflects it once.

## LAND-03 - Rent renegotiation registered twice (Low)

- **Evidence class:** source-verified.
- **Where:** `negotiate_lease` is registered in `src/farmbench/tools/registry/community.ts:1687` and `request_rent_renegotiation` in `src/farmbench/tools/registry/land-auctions.ts:675`; both reach rent renegotiation.
- **Why:** two public names for one economic action invite divergent handling (the same class of defect as the annual-vs-season ecosystem split).
- **Fix:** keep one registration (or make one a strict alias that delegates to the same handler) and document the canonical name.
- **Positive regression:** both spellings produce identical state and one pending request.
- **Negative regression:** a second request while one is pending is refused.

## EXP-01 - No fixed-seed land-expansion margin (High)

- **Evidence class:** committed-artifact (absence).
- **Where:** `docs/reference/scripted-year-baseline.json` is mixed and unprofitable on seeds 1-3; no expansion-only attempt.
- **Fix:** add an expansion lifecycle driver (lease/buy acres + capital) with paired evidence and a provisional band.
- **Positive regression:** 365-day attempt completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.

## Not confirmed / not re-reported

- Lease structure/rent/notice/termination and the fixed finance Night order are live per the prompt.
- Land-enterprise NAV double count is removed (lat.md scoring and enterprise-economics).
- `recordWarehouseReceipt`, `hasWarehouseReceipt`, `COLD_STORE_FLOOD_PROTECTION_FACTOR` and `emergencyMicroDistressReason` are current symbols; no defect found in this pass.
