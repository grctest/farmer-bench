# Stage 2 — Value-added processing

Persona step: convert one raw kg lot into one settled output and consume the source exactly once.

## Source-verified live chain

`src/farmbench/tools/registry/value-added-processing.ts:54` → `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (578–896). The handler:
- requires an installed line and a live source lot (`UNKNOWN_ID`, 585–589),
- enforces a per-line daily kg cap (`CAPACITY_EXCEEDED`, 649–658) and record cap (661–664),
- charges labour + energy (`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`, profile `energyCentsPerKg`) and posts `inventory`/`cash` ledger entries (665–672, 729–748),
- requires positive provenance value (`NO_PROVENANCE`, 693–695),
- consumes the source through `consumeInventoryQuantity` (702–706),
- mints exactly one `processed_<kind>` output lot with `processedFromLotId` (707–773).

## Runtime probe (seed 1)

`process_value_added_batch({lineId:'VAL-LINE-NOPE', lotId:'L-001'})` → `UNKNOWN_ID`, state unchanged. On the success path a batch is recorded in `extendedSystems.valueAdded.batches` and cash is reduced by the posted cost; no successful batch was run because no processing line exists at seed 1 (a `build_processing_line` purchase would be required). This limitation is recorded, not worked around.

## What works / what is broken

- **Works**: one-line/one-lot atomic mutation, real cost posting, real inventory consumption, collision-free output id derived from `batches.length + 1`.
- **Broken**: see stage 6 — the repeat guard is conditional on the output still existing, so the same source lineage can mint a second output after the first is sold.
- **Fix**: add a persistent `sourceLotId` consumption marker that is independent of output-lot survival (e.g. a `consumed: true` flag on the batch plus a check `batches.some(b => b.sourceLotId === lotId)`), or forbid partial batches entirely so a source lot is always fully consumed. Keep the ledger single-shot by the same marker.
