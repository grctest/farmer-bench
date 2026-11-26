# Audit pack — field history and rotation memory (`land/field-rotation-history`)

This pack audits one FarmBench entity end to end against current source. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

## Overall verdict

**Partially functional**.

## Technical support

Harvest and planting write via withFieldHistory (slice -4); rotationAcceptance factors and continuous-corn penalty reach harvested yield and lot value; history is exposed in get_field_status. The merge helpers cited by the prompt have no callers and assertStateInvariants does not check history ordering or duplication.

## Economic results

Not established. Rotation penalties are source-verified multiplicative factors on yield; no fixed-seed season was probed.

## Entity identity

fieldHistory/zoneHistories state bounded to the last four seasons; not a purchasable parcel.

## Stage index

- [Stage 01 — Identity, catalog and discovery](stage-01-identity-catalog-discovery.md)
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

- **F-13** [High] — Documented land-rights and lease advisory helpers have no live caller
- **F-06** [Medium] — Prompt-note defects are stale in current source
- **F-12** [Medium] — Missed-notice renegotiation expiry uses pending status (verified live)
- **F-08** [Medium] — History helpers are caller-free and invariants do not guard history
- **F-10** [Medium] — Observation does not expose parcel-level features or auction soil class

## Trace convention

Every stage document carries an evidence matrix and the full trace: TOOL_REGISTRY → exported schema → `availableToolsForState` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Advisory-only helpers with no live caller are reported as findings. No runtime success is claimed.
