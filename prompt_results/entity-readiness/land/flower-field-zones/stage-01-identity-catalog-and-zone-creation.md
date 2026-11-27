# Stage 01 — Identity, catalog and zone creation (`flower_field_zones` — zoned `cut_flowers` / `sunflower_flowers`)
**Stage verdict:** Partially functional
## Scope
Flower crop ids and bounded zones.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- PREMISE CORRECTION: `catalog/schemas.ts#CROP_IDS` now includes `cut_flowers` and `sunflower_flowers` (lines 59-60) with `FLOWER_CROP_IDS` at line 68 and crop JSON in catalog/data/crops/ (source-verified + committed-artifact). The dated audit's 'no flower crops' Critical finding is stale.
- `field-zones.ts#assertFieldZones`/`#createFieldZones` bound zones 1-6; `ZoneWithCrop`/`ZoneState` carry stands (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Flower ids in CROP_IDS | catalog/schemas.ts:59-60 | source-verified | yes (stale premise corrected) |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Flower crop ids and bounded zones.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | verified from current source |
| Reachable | PASS | verified from current source |
| Executed | PASS | verified from current source |
| Effective | PASS | verified from current source |
| Observable/recoverable | PASS | verified from current source |
| Settled/durable | PASS | verified from current source |
| Repeatable/economical | PASS | verified from current source |
## Linked findings
- F-07: Flower zone lot ids omit the cut ordinal; per-cut history and cross-zone parity are absent
- F-08: There is no flower-cut work-order operation or crew specialty binding
- F-10: Dated audit findings in these folders assert dead helpers and missing observation that current source disproves
## Conclusion
`flower_field_zones` — zoned `cut_flowers` / `sunflower_flowers`: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
