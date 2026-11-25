# Stage 2 — Terms and acquisition (flex crop-share farmer)

## Stage verdict

**Partially functional.** Parcel eligibility, field/parcel materialization and duplicate guards are live; rent per acre and structure are caller-supplied without a catalog floor, and `bid_on_land_auction` settles through the engine helper.

## Scope

`create_lease` with `parcelId`, optional `acres`, `annualRentCentsPerAcre`, `structure`, `leaseId`, plus public `bid_on_land_auction`; fixed/flex/crop-share terms, catalog eligibility, materialized state, engine-derived fees and duplicate guards.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `create_lease` in `src/farmbench/tools/registry/leases.ts#leasesToolEntries:107`; `bid_on_land_auction` in `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries:219`; required alternatives in `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | source-verified |
| Provider schema / aliases | `parcelId`/`parcel_id`, `leaseId`, `structure`, `acres`, `annualRentCentsPerAcre`; auction requires `auctionId`/`auction_id` and `bidCents`/`bidCentsPerAcre`/`bid` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` plus anyOf required alternatives | source-verified |
| Handler | `leases.ts:113-...` validates catalog parcel, acres bounds and structure, then `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`; bid handler calls `src/farmbench/engine/lease-engine.ts#settleLeaseAuction` | source-verified |
| Engine mutation | Materializes leased parcel, plantable field and `LeaseAgreement` with two installments; auction fee derived in engine | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `leaseRentNight` | source-verified |
| Persisted state / invariants | `state.leases.agreements`, `state.land.parcels`, `state.fields`; `assertStateInvariants` | source-verified |
| Observation | `get_lease_status`, `get_land_auctions` | source-verified |
| Ledger / NAV / scoring | Rent installments and auction fees post through `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` reads lease rent | source-verified |

## Positive path

A catalog parcel with no duplicate holding can be leased at the default Story County cash-rent band with `fixed`, `flex` or `crop_share`; the handler creates a plantable field and an agreement with installments on days 1 and 215. An auction bid settles through the engine helper with an engine-derived fee.

## Negative / guard path

Unknown parcel → `UNKNOWN_PARCEL`; already held → `ALREADY_HELD`; acres outside `(0, parcel.acres]` or non-positive rent → `VALIDATION_ERROR`; invalid structure → `VALIDATION_ERROR`. A caller can set an arbitrarily large or small `annualRentCentsPerAcre`, so the term is not state-derived (F3-80-4).

## Citations

`src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`, `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `src/farmbench/engine/lease-engine.ts#settleLeaseAuction`, `src/farmbench/engine/lease-engine.ts#LEASE_INSTALLMENT_DAYS`, `src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND`, `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- F3-80-4 — Medium — `annualRentCentsPerAcre` is caller-supplied with only a positive-finite check; clamp to or derive from `STORY_COUNTY_LAND` bands unless negotiation is explicitly caller-priced.
