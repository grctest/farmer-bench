# Stage 3 — Destination ranking

The agent ranks destinations by freight, basis and queue wait and expects the top-ranked buyer to be the one booked. **Mostly ready:** `rankHaulDestinations` has four live production callers and genuinely supplies `ranked[0].buyerId` to `haul_load`; current source also canonicalizes that buyer id back to the booked receiving key. The remaining gap is that several documented ranking/settlement helpers have no production caller and the engine has no real basis data.

## What works

- `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:178-266`) builds `ElevatorBuyerTerms` from catalog channels, freight (`haulDistanceKm`, `:99-101`), queue depth (`:211,251-257`) and engine-backed terms (`:195,236-247`), then calls `elevatorBuyerAlternatives` (`:260-265`).
- `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:469-548`) folds basis, premium, moisture discount, drying, freight and `queueIdleCents` into `netRevenueCents` (`:506-523`) and sorts by net revenue desc, wait asc, id (`:542-547`).
- Live callers: `get_elevator_matrix` (`logistics.ts:439`), `haul_load` (`:569`), `settle_elevator` (`:863`), `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:202`) and storage overflow (`src/farmbench/tools/registry/storage.ts:752`).
- `haul_load` chooses `ranked[0]?.buyerId` when `dest` is omitted or `'best'` (`logistics.ts:566-580`), and `applyHaulWorkOrder` persists that id on the received lot (`src/farmbench/engine/crop-haul.ts:93`), which `settle_elevator` reads back (`logistics.ts:856-862`).

## What is broken or missing for an AI agent

- **F-06:** `elevatorSettlementCents` (`elevator.ts:264-279`), `selectElevatorBuyer` (`:551-...`), `gradeDiscountTableCents` (`:291-296`), `storageCarryVsSpot` (`:802`) and `harvestIntakeCeiling` (`:894`) appear in public barrels (`src/farmbench/public/engine.ts:476,814`, `public/engine-markets.ts:38,40`) and [[lat.md/marketing-channels#Elevator and freight]] but have no production caller; only `binGradeAfterMixing` is live (`logistics.ts:1049`, `elevator.ts:931`). [[lat.md/marketing-channels#Elevator and freight]]
- An explicit `dest` silently bypasses ranking (`logistics.ts:577-580`) with no `RANKING_BYPASSED` signal.
- Every eligible channel has zero basis/premium: `engineBuyerTermsOverrides` (`logistics.ts:146-167`) has no production writer and the only catalog premiums are on `channel_type:'direct'` channels filtered out at `logistics.ts:212-218`. Queue idle cost is the only differentiator besides freight.

## How to fix

1. Wire `selectElevatorBuyer` into `rankHaulDestinations` (or delete it) and mark the other published lookups as legacy in the docs; make `logistics.ts#ELEVATOR_HANDLING_CENTS_PER_BU` (`:85`, never read) share the live private constant in `crop-haul.ts:13`.
2. Return `rankingBypassed: true` when the caller supplies an explicit `dest` that is not `ranked[0].buyerId`.
3. Populate `buyerTermsOverrides` from engine/catalog state so basis can change the winner (see scenario 33 F-01).

## Evidence

Source-verified: `logistics.ts:99-101,178-266,439,566-580,856-862`; `elevator.ts:264-296,469-548,551,802,894,931`; `crop-haul.ts:93`; `public/engine.ts:476,814`; `public/engine-markets.ts:38,40`. Fixed-seed probe unavailable (F-09). [[lat.md/events-markets#Markets and prices]]
