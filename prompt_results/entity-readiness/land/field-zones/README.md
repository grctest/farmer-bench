# Audit pack — field zones (spatial sub-field truth) (`field-zones`)

Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Overall verdict
**Partially functional**

## Technical support
Zone creation/bounds/commit, per-zone soil/truth, plant/spray/harvest slicing and zone→NAV settlement are live. `zoneCropValues` now values zoned stands in NAV (previously missing). Residual: the published yield roll-up factor and per-zone rotation memory are read-side/unwired (F-04/F-05/F-06).

## Economic results
Not established. Zone value reaches NAV once under `realism_v1` and absent zone keys stay bit-identical under `standard`; no fixed-seed season was probed.

## Persona / frame
AI agent under `realism_v1` (`--cellM 1|5|10`) managing one field as 1–6 zones: samples/plans zones, reads a briefing, commits zone-specific plant/spray/harvest slices, watches history and alerts. Seed/cell size/horizon not probed.

## Entity identity
Per-field `zones`/`zoneSoils`/`zoneHistories` state (1–6 zones), not a purchasable parcel.

## Stage index
- [Identity, catalog and zone creation](stage-01-identity-catalog-and-zone-creation.md)
- [Zone commit and rollback](stage-02-zone-commit-and-rollback.md)
- [Lease terms and renewal](stage-03-lease-terms-and-renewal.md)
- [Soil state and quality](stage-04-soil-state-and-quality.md)
- [Field condition and trafficability](stage-05-field-condition-and-trafficability.md)
- [Crop history and rotation memory](stage-06-crop-history-and-rotation-memory.md)
- [Spatial zones and per-zone truth](stage-07-spatial-zones-and-per-zone-truth.md)
- [Drainage and water interaction](stage-08-drainage-and-water-interaction.md)
- [Zone work-order slicing](stage-09-zone-work-order-slicing.md)
- [Observation and alerts](stage-10-observation-and-alerts.md)
- [Zonal settlement and NAV](stage-11-zonal-settlement-and-nav.md)
- [Profit, invariants and repeatability](stage-12-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary
- **F-04** [Medium] — Field-level rotation quality is live, but per-zone rotation memory is never mirrored into the live penalty
- **F-05** [Low] — Zone roll-up factor remains a read-side summary (zone-to-NAV settlement is now live)
- **F-06** [Medium] — Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Now-fixed vs dated audits
- FIXED: Documented-but-dead land-rights/crop-share/lease helpers now have production callers
- FIXED: Lease notice/renewal/renegotiation chain is live, not silent
- FIXED: Field status and auction reads expose soil class and parcel features
- FIXED: Zoned fields now reach NAV through per-zone stands

## Trace convention
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
