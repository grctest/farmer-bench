# Flower value-added farmer - agentic readiness audit

Audit header (applies to every document here):

- Persona: flower value-added farmer turning stems into bouquets, wreaths and dried products with shelf-life and spoilage management.
- Seed: `--seed 1` (fixed recorded seed; no dispatcher probe run).
- Ruleset: `standard` default; single realism mode for spatial features.
- Opening scenario: default opening farm, 365-day horizon, four phases/day. No live model provider.
- Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.
- Runtime behavior is **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: **Partially functional** - bouquet, wreath and dried-flower processing lines exist with flower input aliases and kg conversion, batches mint `processed_*` lots with lineage, and Night applies one shelf-life haircut; catalog price rows and flower-specific packaging state are missing.
- Economic viability: **Not verifiable** from source alone.

## Index

| Document | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation |
| [02-raw-stem-supply.md](02-raw-stem-supply.md) | Raw stem supply |
| [03-capital-lines.md](03-capital-lines.md) | Capital lines |
| [04-batching.md](04-batching.md) | Bouquet/wreath/dry batching |
| [05-shelf-life-and-packaging.md](05-shelf-life-and-packaging.md) | Shelf life and packaging |
| [06-value-added-sales.md](06-value-added-sales.md) | Value-added sales |
| [07-spoilage-and-lineage.md](07-spoilage-and-lineage.md) | Spoilage and lineage |
| [08-profit-and-repeatability.md](08-profit-and-repeatability.md) | Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Method and limits |

Severity counts: Medium 2, Low 1.

## Headline

The prompt's "no bouquet/wreath/dried product ids" premise is stale: `PROCESSING_LINES` publishes `bouquet`, `wreath` and `dried_flowers` with `inputAliases: ['cut_flowers','sunflower_flowers']` and `inputProductId: 'flower'`, and batches mint `processed_bouquet`/`processed_wreath`/`processed_dried_flowers`. Remaining gaps are in-code prices with no catalog rows (VA-06) and a boolean packaging state that is not flower-aware (VA-04 half-resolved).
