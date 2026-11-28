# The flower value-added farmer — agentic-readiness audit (v6 re-run)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No probe or live provider (no authorization) — runtime **not runtime-probed**. Evidence **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** Flower raw lots, generic postharvest lines, value-added lines with `bouquet`/`wreath`/`dried_flowers` kinds, `process_value_added_batch` with yield ratios and integer kg, one-time raw consumption, Night expiry haircuts via `SHELF_LIFE_SPOILAGE_SHARE`, `finishedGoodSaleGate` and food-safety traceability gates are present. Missing: packaging state, flower finished-good lineage view, catalog-backed product prices, flower heat rule; no runtime replay.
- **Economic viability: Not verifiable.** Raw stems, line capital, labour/energy, spoilage and value-added revenue cannot be reconciled without a run; finished-good prices are provisional in-code (committed-artifact).

## Premise correction (source-verified)

Flowers and flower value-added kinds are implemented; `lat.md/flowers.md` and `lat.md/crop-operations.md` are the design maps.

## Severity counts — Critical 0, High 1, Medium 5, Low 0

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Raw stem supply | Partially functional | [stage-2-raw-stem-supply.md](stage-2-raw-stem-supply.md) |
| 3 Capital lines | Functional (source-only) | [stage-3-capital-lines.md](stage-3-capital-lines.md) |
| 4 Bouquet/wreath/dry batching | Partially functional | [stage-4-bouquet-wreath-dry-batching.md](stage-4-bouquet-wreath-dry-batching.md) |
| 5 Shelf life and packaging | Partially functional | [stage-5-shelf-life-and-packaging.md](stage-5-shelf-life-and-packaging.md) |
| 6 Value-added sales | Partially functional | [stage-6-value-added-sales.md](stage-6-value-added-sales.md) |
| 7 Spoilage and lineage | Partially functional | [stage-7-spoilage-and-lineage.md](stage-7-spoilage-and-lineage.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **AUD-01 (High):** stale premise denies the implemented enterprise.
2. **VA-04 / VA-05 (Medium):** no packaging state; no flower finished-good lineage view.
3. **VA-06 (Medium):** finished-good prices not catalog-backed.

Now-fixed: **AUD-03** (`sell_direct` standing block live).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
