# Verification — `river_bottom_80 (River bottom 80)`

All rows re-derived from current `src/` during this re-run. No runtime command, dispatcher probe, test suite or live provider was run; no operator authorization for a probe was given.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| parcels.json | catalog/data/parcels.json | parseParcelCatalog | source-verified |
| LandParcelState / FieldState | engine/state/land-state.ts; field-state.ts | catalog load | source-verified |
| parcelClosingCostsCents / parcelCapitalGainCents | engine/parcel-transfers.ts:69 | buy/sell | source-verified |
| createLeaseAgreement / renewLeasesOnNoticeDay | engine/lease-engine.ts | lease tools | source-verified |
| LEASE_NOTICE_DAY / LEASE_INSTALLMENT_DAYS | engine/lease-engine.ts:27,30 | lease settlement | source-verified |
| expireRentRenegotiations | engine/lease-engine.ts:1358 | financial-lifecycle.ts:343 | source-verified |
| createSoil / isTrafficable / updateSoilWithFlux | engine/soil.ts | yield/field status | source-verified |
| withFieldHistory / rotationAcceptance | engine/field-history.ts | planting | source-verified |
| assertFieldZones / fieldZonesYieldFactor | engine/field-zones.ts | zone commit | source-verified |
| tileDrainageForSoilWater / drainageNightEffects | engine/tile-drainage.ts | Night | source-verified |
| leaseAuctionReserveCentsPerAcre / settleLeaseAuction | engine/lease-engine.ts | auction | source-verified |
| lienSaleGuard / SALE_REQUIRES_LIEN_RELEASE | engine/lender.ts:655,674 | sell_land | source-verified |
| computeNav / computeDetailedNav / SOIL_QUALITY_CENTS_PER_ACRE | engine/scoring.ts:757,1484,251 | NAV | source-verified |
| buildObservation | engine/observe.ts:2377 | alerts | source-verified |
| assertStateInvariants / runTick | state/invariants.ts:106; tick.ts:80 | commit/tick | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and line citations in this folder.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none. No dispatch, `bun test`, check chain or model call.
- **historical:** prior audit content treated as unverified and rewritten from source.

## Explicit non-claims

- No claim that a fixed-seed 365-day dispatcher run reaches terminal state.
- No claim of river_bottom_80 (River bottom 80)-attributable profitability for seed 1001 or any other seed.
