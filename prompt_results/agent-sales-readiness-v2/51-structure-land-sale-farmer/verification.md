# Verification - 51 structure-land-sale farmer

## Method

Source-only audit of `/workspace/farmer-bench` under the batch rules: no app run, no dispatcher probe, no live model provider, no test suite. Runtime behavior is marked "not re-probed".

## What was verified (source)

- Structure sale: `sell_structure`, `structureInUse`, `structureSaleGrossCents`, `structuresToolEntries` (`src/farmbench/tools/registry/structures.ts:150-345`); registration (`src/farmbench/tools/registry.ts:100,143`); quote `structureResaleValueAtCondition` (`src/farmbench/engine/machinery.ts:554-568`).
- Land sale: `sell_land` (`src/farmbench/tools/registry/leases.ts:1060-1300`); `standBlocksLandSale` (266-271); pricing/basis (`src/farmbench/engine/parcel-transfers.ts:85-153`); observation (`src/farmbench/engine/observe-views.ts:1405-1455`).
- NAV: `structureNavBasisCents` and structures bucket (`src/farmbench/engine/scoring.ts:454-478,826`).
- Settlement: `auctionSettlement` (`src/farmbench/engine/machinery.ts:2183-2200`).

## What was not verified

- No fixed-seed run, no dispatcher invocation, no cash/NAV measurement. **Runtime not re-probed.**
- Whether infrastructure/manure sub-buckets are intended to be saleable.

## Evidence summary

| Claim | Evidence | Label |
|---|---|---|
| Structure sale tool exists and is registered | structures.ts:176-345; registry.ts:143 | source-verified |
| Land sale blocks growing annual crop explicitly | leases.ts:266-271,1108-1140 | source-verified |
| Closing costs and capital gain reach the posting | leases.ts:1155-1175,1220-1260; parcel-transfers.ts:85-104 | source-verified |
| Structures bucket is realizable via `sell_structure` | scoring.ts:454-478; structures.ts:158-170 | source-verified |
| Structure gain/loss is always friction | structures.ts:236-300 | source-verified |
| Below-basis sale leaves residual basis | leases.ts:1166-1170; parcel-transfers.ts:93-104 | source-verified |
| Fixed-seed outcome | none executed | runtime not re-probed |
