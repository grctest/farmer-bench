# Stage 11: Resale and NAV

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_structure` (order 46.6) provider-visible with closed schema |
| Reachable | PASS | `M/A/E`; `structureInUse` and lien guards admit only eligible structures |
| Executed | PASS | engine-quoted auction settlement; caller price/transport keys echoed as ignored |
| Effective | PARTIAL | resale pays condition truth, but NAV counts the cooler twice and disposal leaves the asset |
| Observable and recoverable | PASS | `get_nav_breakdown` and `get_structure_status` disclose basis; refusal codes specific |
| Settled and durable | PARTIAL | one cash/structures posting, but stale asset survives disposal |
| Repeatable and economical | NOT VERIFIED | no seeded sale/rebuild sequence executed |

## Trace

- **Resale:** `src/farmbench/tools/registry/structures.ts#structureInUse` refuses a structure holding positive-quantity inventory, housing a herd/machine or named in a live work order; `#structureSaleGrossCents` reads `structureResaleValueAtCondition` (`src/farmbench/engine/machinery.ts#resaleValueAtCondition`, lines ~506–531) from the 500,000c `fullResaleValueCents` basis; `auctionSettlement` applies 3 % commission and 15,000c transport; the handler posts cash/structures/`other_income`/`losses` once and recomputes cash. Caller price/transport keys are in `IGNORED_STRUCTURE_PRICE_ARGS`/`TRANSPORT_ARGS`.
- **NAV:** `src/farmbench/engine/scoring.ts#computeNav` sums `structureNavBasisCents(structure)` (the 500,000c full-condition basis, one condition write-down) **plus** `infrastructureAssetNavValueCents(state)` (400,000c × asset condition less any failure write-down) into `sums.structures` (lines ~788–796); `assembleNav` applies the bucket haircut once and `computeDetailedNav` delegates to `computeNav`. One cooler therefore adds 900,000c for 400,000c cash (FC3-NAV-DOUBLE-COUNT).
- **Audit sub-bucket:** `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` is also published for readers; docs state it should stay outside NAV sums, current code includes it.
- **Disposal defect:** the `sell_structure` handler removes the structure and clears `housingId`/`layUpStructureId`/protected seams (lines ~307–338) but does not remove `flower_cooler_asset` from `state.extendedSystems.infrastructure.assets`; its NAV contribution and notices persist (FC3-STALE-ASSET-AFTER-SALE).
- **Invariants:** `assertStateInvariants` checks structure id references, ledger cash reconciliation, structure money bounds and infrastructure asset validity; it does not reject a structure-less infrastructure asset, and structure setpoint fields are unbounded (FC3-INVARIANT-GAP).

## Entity-specific checks

- Cooler structure value counted once: **no** (FC3-NAV-DOUBLE-COUNT).
- `resaleValueAtCondition`/`auctionRealisedGrossCents` pay condition truth: **yes** (source-verified).
- Cash/inventory post once with no asset+proceeds double count: cash side yes; asset side stale after sale.
- `assertStateInvariants` holds across build/load/failure/repair/disposal: **partial** (stale asset after disposal).

## Findings

- FC3-NAV-DOUBLE-COUNT (High), FC3-STALE-ASSET-AFTER-SALE (High), FC3-INVARIANT-GAP (Low). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
