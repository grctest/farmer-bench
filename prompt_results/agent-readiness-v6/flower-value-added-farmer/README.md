# Flower value-added farmer — agent readiness audit (v6)

**Persona:** stem-to-finished-good processor: bouquets, wreaths, dried flowers; shelf life, packaging, spoilage, traceability.
**Verdict: Partially functional.** Technical support: three ornamental lines accept flower bunches, mint `processed_*` lots, decay and spoil on the Night pass, and sell through guarded outlets with lineage; packaging state is engine-only and the catalog has no `processed_*` rows. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted crop-operations, marketing-channels, enterprise-economics, compliance-trade, crops, finance, tool-catalog/tool-plumbing/tool-domains, invariants, scoring; root `README.md`, `CHANGELOG.md`.
- Trace: `get_value_added_status` → `harvest_field`/`process_harvest_lot` → `build_processing_line` → `process_value_added_batch` → `advanceProcessingNight` → `sell_product`/`sell_direct` → provenance/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Raw stem supply | fully functional | [stage-2-raw-stem-supply.md](stage-2-raw-stem-supply.md) |
| 3 | Capital lines | fully functional | [stage-3-capital-lines.md](stage-3-capital-lines.md) |
| 4 | Bouquet/wreath/dry batching | partially functional | [stage-4-batching.md](stage-4-batching.md) |
| 5 | Shelf life and packaging | partially functional | [stage-5-shelf-life-and-packaging.md](stage-5-shelf-life-and-packaging.md) |
| 6 | Value-added sales | fully functional | [stage-6-value-added-sales.md](stage-6-value-added-sales.md) |
| 7 | Spoilage and lineage | fully functional | [stage-7-spoilage-and-lineage.md](stage-7-spoilage-and-lineage.md) |
| 8 | Profit and repeatability | partially functional | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| VA-1 | Medium | `PROCESSING_LINES` prices are in-code with no catalog `processed_*` rows (prior VA-06) | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`, `#finishedGoodPriceCentsPerKg` |
| VA-2 | Medium | Packaging is engine-side only; the tool passes four args and no public packaging state exists (prior VA-04 half-resolved) | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` |
| VA-3 | Medium | Finished flower goods are mass-denominated (kg) while the raw lot is bunch-denominated; the conversion is explicit but the batch boundary loses integer-bunch identity | `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` |
| VA-4 | Low | No flower NAV line; finished-good value rides shared inventory buckets | `src/farmbench/engine/state/nav.ts#detailedNavSync` |
| VA-5 | Low | The prompt's AUD-02 note is stale: ornamental flower ids have a calibrated heat rule | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` |

VA-05 (provenance to the raw bunch lot) and AUD-03 (`buyerStandingBlock`) are resolved. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
