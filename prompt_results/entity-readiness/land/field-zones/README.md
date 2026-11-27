# Audit pack — field zones (`land/field-zones`)

This pack audits one FarmBench entity end to end against current source. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

## Overall verdict

**Partially functional**.

## Technical support

Zones are committed at opening by scenario.ts#buildSingleZoneForField/#buildCloneHalfZonesForField, validated by assertFieldZones, observed by get_zone_detail/get_field_status and valued by zoneCropValues in NAV. Zone-targeted spray blocks are live under realism_v1. Agent-side sampling/planning/commit is dead and createFieldZones does not exist.

## Economic results

Not established. Zone stands contribute to growing-crop NAV without double count; no runtime zone-season was probed.

## Entity identity

Per-field zones state: 1-6 zones with soils and yieldPotentialPct; realism_v1 only, standard omits zone keys.

## Stage index

- [Stage 01 — Identity, catalog and discovery](stage-01-identity-catalog-discovery.md)
- [Stage 02 — Zone commit and rollback](stage-02-zone-commit-and-rollback.md)
- [Stage 03 — Lease terms and renewal](stage-03-lease-terms-and-renewal.md)
- [Stage 04 — Soil state and quality](stage-04-soil-state-and-quality.md)
- [Stage 05 — Field condition and trafficability](stage-05-field-condition-and-trafficability.md)
- [Stage 06 — Crop history and rotation memory](stage-06-crop-history-and-rotation-memory.md)
- [Stage 07 — Spatial zones and per-zone truth](stage-07-spatial-zones-and-per-zone-truth.md)
- [Stage 08 — Drainage and water interaction](stage-08-drainage-and-water-interaction.md)
- [Stage 09 — Zone work-order slicing](stage-09-zone-work-order-slicing.md)
- [Stage 10 — Observation and alerts](stage-10-observation-and-alerts.md)
- [Stage 11 — Zonal settlement and NAV](stage-11-zonal-settlement-and-nav.md)
- [Stage 12 — Profit, invariants and repeatability](stage-12-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary

- **F-05** [High] — Zone builders and createFieldZones are absent or caller-free
- **F-13** [High] — Documented land-rights and lease advisory helpers have no live caller
- **F-06** [Medium] — Prompt-note defects are stale in current source
- **F-12** [Medium] — Missed-notice renegotiation expiry uses pending status (verified live)
- **F-08** [Medium] — History helpers are caller-free and invariants do not guard history
- **F-10** [Medium] — Observation does not expose parcel-level features or auction soil class

## Trace convention

Every stage document carries an evidence matrix and the full trace: TOOL_REGISTRY → exported schema → `availableToolsForState` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Advisory-only helpers with no live caller are reported as findings. No runtime success is claimed.
