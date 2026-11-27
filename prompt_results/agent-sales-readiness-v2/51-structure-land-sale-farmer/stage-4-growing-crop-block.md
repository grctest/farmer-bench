# Stage 4 — Growing-crop block

The v1 complaint that the block was sticky for failed/perennial stands is fixed in current source: `standBlocksLandSale` narrows the predicate to live growth stages, and the rejection now carries explicit recovery affordances. The block is a real pre-ledger rejection, not a notice-only result.

## What works

- `standBlocksLandSale(stand)` returns true only when `stand.stage !== 'failed'` and `valuation?.kind !== 'perennial'` (`src/farmbench/tools/registry/leases.ts:82-87`); it is applied per field on the target parcel before any quote or ledger work (`:383-388`). [[lat.md/crops#Yield and harvest]]
- A blocked sale returns `PRECONDITION_FAILED` with `reason: 'a growing crop stand occupies the parcel'`, `rejectionCode: 'CROP_STAND_BLOCKS_SALE'`, the stand stage, `enablingTool: 'terminate_crop'` with exact `fieldId`/`cropId` args, and `alternativeEnablingTool: 'harvest_field'` (`leases.ts:389-410`).
- Non-blocking stands (failed or perennial) are still enumerated in `clearedStands` result data (`leases.ts:411-420,524`), so the agent gets an audit trail of what was present.
- Harvest/cover-termination/terminate-crop settlement clears `cropStand` (`src/farmbench/engine/crop-completion.ts`), so the gate is temporal rather than a dead end. The same block is applied to energy conversion with `enablingTool: 'terminate_crop'` (`src/farmbench/engine/diversified-enterprises.ts:522-528`).

## What is broken or missing for an AI agent

- Observation does not publish the block: `sales.assetSales.parcels` has no `saleBlockedReason`/`standStage` (`src/farmbench/engine/observe-views.ts:781-804`), so the rejection is the only discovery mechanism (F-04).
- `terminate_crop` is a work order; without a bound machine/operator it can stay `proposed` and never clear the stand (`src/farmbench/tools/registry-work-orders.ts`), delaying an otherwise valid sale. The tool offers no direct clear action.
- A perennial parcel can pass the gate while its `cropStand` remains recorded; the sale then filters the field out (`leases.ts:505`) without an explicit perennial-clearing notice beyond `clearedStands`.

## How to fix

1. Add `saleBlockedReason`, `standStage` and the recovery `enablingTool` to the observation parcel slice.
2. Provide a direct, crew-free stand-clearing action (or auto-activate the terminate work order) so a solo agent can unblock a parcel in one step.
3. Add a fixed-seed test: plant → attempt `sell_land` (rejected) → clear stand → sell succeeds with no mutation on the rejected attempt.

## Evidence

`src/farmbench/tools/registry/leases.ts:82-87,383-420,524`; `src/farmbench/engine/observe-views.ts:781-804`; `src/farmbench/engine/crop-completion.ts`; `src/farmbench/engine/diversified-enterprises.ts:522-528`. [[lat.md/crops#Yield and harvest]] Probe unavailable (EIO), see F-10.
