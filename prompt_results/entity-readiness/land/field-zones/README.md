# Audit pack — field zones
Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Overall verdict

**Partially functional**
## Technical support

Zones are bounded, committed, plant-time effective and observable under realism_v1; work-order slicing and spray blocks are live. The advertised roll-up into field yield/NAV is read-side only (F-05). Standard runs stay bit-identical when zone keys are absent.
## Economic results

Not established. Per-zone yield potential reaches stands via validateZonePlant; the roll-up factor itself does not move NAV. No fixed-seed zoned season was probed.
## Persona / frame

AI agent under realism_v1 with --cellM 1|5|10 managing one field as up to six zones; samples/plans zones, reads a briefing, commits zone slices. Seed/cell size not probed.
## Entity identity

per-field `zones` state (1-6 management zones)
## Stage index
- [Stage 01 — Identity, catalog and zone creation](stage-01-identity-catalog-and-zone-creation.md)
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
- [findings-and-fixes.md](findings-and-fixes.md)- [verification.md](verification.md)
## Findings summary
- **F-05** [Medium] — Zone roll-up factor is published in a read view but is not itself a settlement input
- **F-04** [Medium] — Rotation-quality helper chain has no live caller
- **F-10** [Low] — Dated audit findings in these folders assert dead helpers and missing observation that current source disproves

## Trace convention

`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
