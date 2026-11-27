# Flower value-added farmer (bouquets, wreaths, dried stems) — agentic readiness audit (v6)

## Overall verdict

**Not functional.** Value-added lines and food-safety settlement are live generic seams, but `PROCESSING_LINES` offers only cheese, butter, canning, freezing and curing with food-style inputs; there is no flower raw-input alias, no bouquet/wreath/dried product id, no packaging state, and no flower finished-good price. A stem-to-bouquet chain cannot be named or settled. No runtime success claimed.

- **Technical support:** Not functional for flower value-added; generic `processed_*` plumbing is partially functional. See Critical FV-01…FV-04.
- **Economic viability:** Not verifiable. No fixed-seed flower value-added run executed; committed whole-farm baseline is not a bouquet-line comparator (`README.md:3`, committed-artifact).

## Scope

`prompts/97-flower-value-added-farmer.md` §3 stages 1–8: orientation, raw stem supply, capital lines, bouquet/wreath/dry batching, shelf life and packaging, value-added sales, spoilage and lineage, profit and repeatability. Cheese/butter/canning/freezing/curing recipes, grain storage and herd withdrawal out of scope except as generic owners of shared line/food-safety code. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon.

## Method and evidence labels

Prompt read in full; all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` read before current `src/`; prior audits only as leads. Chain: `TOOL_REGISTRY` → schemas/aliases → availability → validation → `invokeTool` → handler → engine → Night → observation → ledger/NAV → invariants, with live-caller searches. Labels: **source-verified**, **committed-artifact**, **historical**. **Nothing runtime-probed**.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 4 | 2 | 1 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Raw stem supply | Not functional | [stage-2-raw-stem-supply.md](stage-2-raw-stem-supply.md) |
| 3 Capital lines | Partially functional | [stage-3-capital-lines.md](stage-3-capital-lines.md) |
| 4 Bouquet/wreath/dry batching | Not functional | [stage-4-bouquet-wreath-dry-batching.md](stage-4-bouquet-wreath-dry-batching.md) |
| 5 Shelf life and packaging | Not functional | [stage-5-shelf-life-and-packaging.md](stage-5-shelf-life-and-packaging.md) |
| 6 Value-added sales | Partially functional | [stage-6-value-added-sales.md](stage-6-value-added-sales.md) |
| 7 Spoilage and lineage | Partially functional | [stage-7-spoilage-and-lineage.md](stage-7-spoilage-and-lineage.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **FV-01 (Critical):** no flower raw-input product id or alias (`value-added-processing.ts#rawInputProductId:181`).
2. **FV-02 (Critical):** no bouquet/wreath/dried product ids or line profiles (`#PROCESSING_LINES:38`).
3. **FV-03 (Critical):** no packaging state; shelf life is generic (`#SHELF_LIFE_SPOILAGE_SHARE:208`).
4. **FV-04 (Critical):** no `finishedGoodPriceCentsPerKg` entry for a flower finished good (`#finishedGoodPriceCentsPerKg:145`).
5. **FV-05 (High):** no flower lineage reaching a raw stem lot.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
