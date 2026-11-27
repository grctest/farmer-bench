# Verification — `river_bottom_80 (River bottom 80)`

All rows re-derived from current `src/`. No runtime probe, test suite or live provider was run. Intermittent unreadable files were retried; no absent-symbol claim rests on a failed read.

| Symbol | Location | Live caller / status | Class |
|---|---|---|---|
| `parseParcelCatalog` | catalog/parcels.ts:109,113 | catalog load | source-verified |
| `LandParcelState` | state/land-state.ts:17 | scenario / NAV | source-verified |
| `parcelClosingCostsCents` / `parcelCapitalGainCents` / `parcelSaleQuoteCents` / `parcelSaleNetCashCents` | parcel-transfers.ts:65,74,118,129 | sale path / observation | source-verified |
| `createLeaseAgreement` / `LEASE_NOTICE_DAY` / `LEASE_INSTALLMENT_DAYS` | lease-engine.ts:158,26,29 | lease lifecycle | source-verified |
| `renewLeasesOnNoticeDay` / `expireRentRenegotiations` | lease-engine.ts:1193,1362 | lending-night.ts:128-129; financial-lifecycle.ts:343 | source-verified |
| `createSoil` / `isTrafficable` / `updateSoilWithFlux` | soil.ts:189,630,491 | agronomy | source-verified |
| `withFieldHistory` / `rotationAcceptance` | field-history.ts:65,107 | crop-completion.ts; yield.ts | source-verified |
| `assertFieldZones` / `fieldZonesYieldFactor` | field-zones.ts:68,170 | crop-zones.ts | source-verified |
| `tileDrainageForSoilWater` / `drainageNightEffects` | tile-drainage.ts:216,726 | agronomy-field-weather.ts:260 | source-verified |
| `leaseAuctionReserveCentsPerAcre` / `settleLeaseAuction` | lease-engine.ts:691,809 | land-auctions.ts:103,367 | source-verified |
| `computeNav` / `computeDetailedNav` / `SOIL_QUALITY_CENTS_PER_ACRE` | scoring.ts:744,1484,251 | NAV scoring | source-verified |
| `lienSaleGuard` / `forcedLiquidationBreakdown` | transaction-friction.ts; scoring.ts:954 | sale / liquidation | source-verified |
| `buildObservation` | observe-views.ts:2353 | observation path | source-verified |
| `assertStateInvariants` | state/invariants.ts:104 | tick/effects | source-verified |

**Non-claims.** No fixed-seed dispatcher success claimed; no parcel-attributable profit claimed; no claim that private constants are exported (F-01).
