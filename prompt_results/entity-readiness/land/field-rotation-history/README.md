# Audit pack — field history and rotation memory (`field-rotation-history`)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: F-04 — Per-zone rotation memory is mirrored only at zone creation; harvest never refreshes `field; F-06 — Per-zone series lack invariant/dedup coverage; dedicated dedup helpers remain unwired [Low

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional**

## Technical support

Field-level rotation memory is a live loop: harvest writes a bounded four-season `fieldHistory`, `refinedRotationQualityFactor` feeds stand `managementQuality`, soybean legume N credit is posted, and `assertHistoryAndGradedLots` rejects over-cap / duplicate-year field history. Per-zone history is now mirrored into `field.zoneHistories` **at zone creation** via `withFieldZoneHistories`, but the live harvest commit never refreshes that store, so `zonedRotationPenaltyFactor` reads a stale/empty series (F-04). The dedup helpers remain unwired and no invariant covers the per-zone series (F-06).

## Economic results

Not established. Rotation quality is a priced factor in stand management quality; a fixed-seed 365-day season was **not** re-probed, and per-zone effects are inert. Neither generic reference profitability nor one seed establishes entity profitability.

## Persona / frame

AI agent on a field with recorded past crops: reads history, plans a rotation avoiding penalties, checks N/quality credit, verifies second-season persistence. Seed/ruleset/horizon not probed.

## Entity identity

A field's `fieldHistory` / `zoneHistories` state, bounded to the last four seasons.

## Stage index

- [Stage 01 — Identity, catalog and discovery](stage-01-identity-catalog-and-discovery.md)
- [Stage 02 — History write and bounding](stage-02-history-write-and-bounding.md)
- [Stage 03 — Lease terms and renewal](stage-03-lease-terms-and-renewal.md)
- [Stage 04 — Soil state and quality](stage-04-soil-state-and-quality.md)
- [Stage 05 — Field condition and trafficability](stage-05-field-condition-and-trafficability.md)
- [Stage 06 — Crop history and rotation memory](stage-06-crop-history-and-rotation-memory.md)
- [Stage 07 — Spatial zones and per-zone truth](stage-07-spatial-zones-and-per-zone-truth.md)
- [Stage 08 — Drainage and water interaction](stage-08-drainage-and-water-interaction.md)
- [Stage 09 — Rotation-aware planning](stage-09-rotation-aware-planning.md)
- [Stage 10 — Observation and alerts](stage-10-observation-and-alerts.md)
- [Stage 11 — History durability and invariants](stage-11-history-durability-and-invariants.md)
- [Stage 12 — Profit, invariants and repeatability](stage-12-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary

- **F-04 [Medium]** — Per-zone rotation memory is mirrored only at zone creation; harvest never refreshes `field.zoneHistories`, so the live per-zone penalty is inert.
- **F-06 [Low]** — Per-zone series lack invariant/dedup coverage; dedicated dedup helpers remain unwired (field-level invariant now live — partial resolution).

## Now-fixed vs dated audits

- FIXED: Documented-but-dead land-rights/crop-share/lease helpers now have production callers.
- FIXED: Lease notice/renewal/renegotiation chain is live, not silent.
- FIXED: `get_field_status` exposes soil class, parcel features and the bounded four-season history.
- FIXED: Zoned fields reach NAV through per-zone stands (`zoneCropValues`).
- FIXED: `assertHistoryAndGradedLots` enforces the field-history cap and unique years.
- PARTIAL: Per-zone history is mirrored at zone creation (`withFieldZoneHistories`), but not at harvest.

## Trace convention

`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
