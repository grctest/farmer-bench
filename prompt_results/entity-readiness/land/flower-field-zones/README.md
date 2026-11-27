# Audit pack — flower field zones
Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Overall verdict

**Partially functional**
## Technical support

Current source DOES implement flower crops, persisted per-zone cut counters, bunch units with a bushel gate, and state-derived florist grades. The remaining loop gaps are lot identity per cut, per-cut history/cross-zone parity, and a flower-cut work-order operation with crew binding (F-07/F-08). The dated 'no flowers' Critical findings are stale.
## Economic results

Not established. Catalog magnitudes are provisional estimate/low confidence (crop JSON); no fixed-seed four-cut-per-zone season was probed. Bunch units must not be conflated with bushels.
## Persona / frame

AI agent playing a 365-day season growing both flowers on zoned fields: four repeat cuts, bunch lots, per-zone weather, rotation memory. Seed/ruleset not probed.
## Entity identity

`flower_field_zones` — zoned `cut_flowers` / `sunflower_flowers`
## Stage index
- [Stage 01 — Identity, catalog and zone creation](stage-01-identity-catalog-and-zone-creation.md)
- [Stage 02 — Per-zone planting and identity](stage-02-per-zone-planting-and-identity.md)
- [Stage 03 — Per-zone GDD, maturity and repeat-cut parity](stage-03-per-zone-gdd-maturity-and-repeat-cut-parity.md)
- [Stage 04 — Zone weather, soil and trafficability](stage-04-zone-weather-soil-and-trafficability.md)
- [Stage 05 — Zone-scoped cut work orders](stage-05-zone-scoped-cut-work-orders.md)
- [Stage 06 — Bunch/stem units and no-bushel fallback](stage-06-bunch-stem-units-and-no-bushel-fallback.md)
- [Stage 07 — Per-zone quality and unique lot ids](stage-07-per-zone-quality-and-unique-lot-ids.md)
- [Stage 08 — Heterogeneous-field rollup and observation](stage-08-heterogeneous-field-rollup-and-observation.md)
- [Stage 09 — Rotation memory and repeat seasons](stage-09-rotation-memory-and-repeat-seasons.md)
- [Stage 10 — Failure modes and recovery](stage-10-failure-modes-and-recovery.md)
- [Stage 11 — Profit, invariants and repeatability](stage-11-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)- [verification.md](verification.md)
## Findings summary
- **F-07** [High] — Flower zone lot ids omit the cut ordinal; per-cut history and cross-zone parity are absent
- **F-08** [Medium] — There is no flower-cut work-order operation or crew specialty binding
- **F-10** [Low] — Dated audit findings in these folders assert dead helpers and missing observation that current source disproves

## Trace convention

`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
