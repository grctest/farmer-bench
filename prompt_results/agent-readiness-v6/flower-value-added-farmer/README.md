# Audit index — The flower value-added farmer

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** packaging now reachable (VA-04 resolved); VA-06 (in-code prices) and AUD-02 remain. **Still open:** VA-06 Medium; AUD-02 Medium; AUD-01 premise drift. **Resolved since prior audit:** VA-05, VA-04 (newly resolved), AUD-03.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



**Overall verdict: Partially functional.** Value-added lines, batching, shelf-life spoilage, sale gates, and finished-good lineage are live; but the packaging mechanic is engine-only (not exposed through the public tool) and finished-good prices are provisional in-code rather than catalog-backed. Economics are **not verifiable** from source alone.

Control (every matrix): seed **1** recorded, **not executed** (no dispatcher-probe or live-model authorization); ruleset **`standard`**; scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. Runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Stage index

| Stage | Focus | Stage verdict |
|---|---|---|
| [1 — Orientation](stage-1-orientation.md) | lots, lines, capacity, shelf life, prices | Supported |
| [2 — Raw stem supply](stage-2-raw-stem-supply.md) | stem raw lot, grade, one-time consumption | Supported (AUD-01 premise stale) |
| [3 — Capital lines](stage-3-capital-lines.md) | line build, catalog kind, capital/NAV, ids | Supported |
| [4 — Batching](stage-4-bouquet-wreath-dry-batching.md) | yield, integer kg, cost, capacity, rollback | Supported |
| [5 — Shelf life and packaging](stage-5-shelf-life-and-packaging.md) | spoilage live; packaging engine-only | Partial (VA-04) |
| [6 — Value-added sales](stage-6-value-added-sales.md) | outlets reject spoiled/untraceable, ignore caller price | Supported |
| [7 — Spoilage and lineage](stage-7-spoilage-and-lineage.md) | finished-good → raw bunch lineage | Supported (VA-05 resolved) |
| [8 — Profit and repeatability](stage-8-profit-and-repeatability.md) | cash/NAV, second batch, year rollover | Partial (VA-06) |

## Findings summary

- **VA-06 — Medium** (still reproduces): finished-good prices are an in-code provisional register, not catalog rows.
- **VA-04 — Medium** (partially resolved): `packagingState`/bonus shelf life exist in the engine but are not exposed via `process_value_added_batch`.
- **AUD-02 — Medium** (still reproduces): no flower branch in `floweringHeatGroup`/`FLOWERING_HEAT_RULES`.
- **AUD-01 — Low** (not a source defect): prompt premise "no bouquet/wreath/dried products" is stale.

## Now-fixed since the prior audit (do not re-report)

- **VA-05** finished-good lineage — `getLotProvenance` resolves `processedFromLotId` to the raw bunch lot (`tools/registry/quotes.ts:571-595`).
- **AUD-03** buyer standing — `market-channels.ts:359`.
- No source, test, config, catalog, `lat.md/`, or prompt was modified by this audit.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).