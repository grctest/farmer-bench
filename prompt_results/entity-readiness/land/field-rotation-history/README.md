# Audit pack — field history and rotation memory (`field-rotation-history`)

Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Overall verdict
**Partially functional**

## Technical support
Field-level rotation memory is a live loop: harvest writes a bounded four-season history, `refinedRotationQualityFactor` feeds stand quality, and soybean legume N credit is posted. The per-zone store, dedicated quality helpers and dedup invariant are unwired (F-04/F-06).

## Economic results
Not established. Rotation quality is a priced factor in stand management quality; no fixed-seed season was probed and per-zone effects are inert.

## Persona / frame
AI agent on a field with recorded past crops: reads history, plans a rotation avoiding penalties, checks N/quality credit, verifies second-season persistence. Seed/ruleset/horizon not probed.

## Entity identity
A field's `fieldHistory`/`zoneHistories` state, bounded to the last four seasons.

## Stage index
- [Identity, catalog and discovery](stage-01-identity-catalog-and-discovery.md)
- [History write and bounding](stage-02-history-write-and-bounding.md)
- [Lease terms and renewal](stage-03-lease-terms-and-renewal.md)
- [Soil state and quality](stage-04-soil-state-and-quality.md)
- [Field condition and trafficability](stage-05-field-condition-and-trafficability.md)
- [Crop history and rotation memory](stage-06-crop-history-and-rotation-memory.md)
- [Spatial zones and per-zone truth](stage-07-spatial-zones-and-per-zone-truth.md)
- [Drainage and water interaction](stage-08-drainage-and-water-interaction.md)
- [Rotation-aware planning](stage-09-rotation-aware-planning.md)
- [Observation and alerts](stage-10-observation-and-alerts.md)
- [History durability and invariants](stage-11-history-durability-and-invariants.md)
- [Profit, invariants and repeatability](stage-12-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary
- **F-04** [Medium] — Field-level rotation quality is live, but per-zone rotation memory is never mirrored into the live penalty
- **F-06** [Medium] — Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Now-fixed vs dated audits
- FIXED: Documented-but-dead land-rights/crop-share/lease helpers now have production callers
- FIXED: Lease notice/renewal/renegotiation chain is live, not silent
- FIXED: Field status and auction reads expose soil class and parcel features
- FIXED: Zoned fields now reach NAV through per-zone stands

## Trace convention
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
