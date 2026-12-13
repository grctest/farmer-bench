# irrigated_120 findings and fixes

All findings **source-verified**; no runtime probe.

## IR-01 (High) - Acquired fields lose `irrigation_pivot`, breaking field-side water identity

- **Where:** `src/farmbench/tools/registry/leases.ts#buy_land` field literal (no `parcelFeatures`); `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (no `parcelFeatures`); opening field sets them (`src/farmbench/engine/scenario.ts` ~709). Consumers: `src/farmbench/engine/water-operations.ts` (~651, winterise `hasSystem`), `src/farmbench/engine/observe-alerts.ts` (~3336, service readout), `src/farmbench/engine/water-rights.ts` (~1708, irrigation completion passes `undefined`).
- **Why:** `ensureFieldWater` creates a right only when `parcelSupportsIrrigation(features)`; the tool feasibility path passes catalog features, but field-side paths pass field features or nothing. A bought/auctioned pivot parcel can therefore appear irrigable in the tool and be treated as dryland at winterisation, readout or completion.
- **Fix:** Set `parcelFeatures: [...parcel.features]` (and the same setback/microclimate defaults as the opening field) in both acquisition paths; alternatively make every consumer resolve the catalog parcel by `field.parcelId` before falling back.
- **Positive regression:** a bought `irrigated_120` field reports the pivot in status, winterises, and completes an irrigation pass.
- **Negative regression:** a parcel with no pivot stays blocked with `NO_IRRIGATION_SYSTEM`.

## IR-02 (Medium) - Published auction rent is not the bid gate

- **Where:** `src/farmbench/tools/registry/land-auctions.ts`; `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre`.
- **Why:** Lot rent 28,000¢/ac vs engine reserve 24,371 (cycle 1), 14,623 (0.6), 34,120 (1.4).
- **Fix:** Publish the authoritative reserve and label the catalog rent advisory when the engine reserve gates.
- **Positive regression:** displayed rent equals the minimum accepted bid.
- **Negative regression:** no-purchase-price parcels keep catalog-rent gating.

## IR-03 (Low) - Pivot feature vs pivot machine

- **Where:** `src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation`; `src/farmbench/engine/machinery-system.ts` (~1882, `equipmentId !== 'irrigation_pivot'` guard).
- **Why:** The feature implies a water right, not the physical pivot; an agent may expect to irrigate without the machine.
- **Fix:** Guide/status note that both the water right (feature) and the pivot machine/install are required.

## IR-04 (Low) - Documented dead helpers have advisory callers

- **Where:** `src/farmbench/tools/registry/leases.ts` ~1861, ~2103, ~2117; `src/farmbench/tools/registry/observability.ts` ~622-630.
- **Fix:** Update docs to "advisory quote".

## IR-05 (Low) - Private constants cited as public

- **Where:** `src/farmbench/engine/lease-engine.ts` (`SOIL_RENT_MULTIPLIER` and cycle constants are private aliases of `LEASE_AUCTION_PRICING`).
- **Fix:** Cite the public table or export the aliases.
