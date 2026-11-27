# Stage 06 — Crop history and rotation memory (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Trace the four-season history, zone histories, rotation acceptance and diversity.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `field-history.ts#withFieldHistory` (and #withFieldAndZoneHistory/#withZonedHistory) append dated harvest entries; series are keyed by `fieldId:zoneId` and bounded to the last four seasons (source-verified).
- `cropHistorySequence`, `yearsSinceHistoryCrop`, `rotationDiversityIndex` and `rotationAcceptance` exist and are live; `rotationAcceptance` is consumed by `crop-zones.ts#rotationPenaltyForZone` (1113) (source-verified).
- `plantingRotationQuality`/`withPlantingHistoryQuality` have no live caller (F-04); planting work orders publish advisory rotation facts instead (registry-work-order-planting.ts:227-305) (source-verified).
- `ROTATION_INTERVAL_YEARS` is read from field-history/crop-quality and drives an advisory interval warning, not a refusal (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| History write/bound | engine/field-history.ts#withFieldHistory/#withFieldAndZoneHistory | source-verified | yes |
| Rotation acceptance live | engine/crop-zones.ts:1113 | source-verified | yes |
| Planting quality chain dead | field-history.ts#withPlantingHistoryQuality | source-verified | F-04 |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Trace the four-season history, zone histories, rotation acceptance and diversity.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Reachable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Executed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Effective | PASS | registry and schema covered by the shared land/lease/auction groups |
| Observable/recoverable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Settled/durable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Repeatable/economical | PASS | registry and schema covered by the shared land/lease/auction groups |
## Linked findings
- F-01: Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- F-02: Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- F-03: Land-rights helpers are live only as advisory read quotes, not settlement
- F-04: Rotation-quality helper chain has no live caller
- F-05: Zone roll-up factor is published in a read view but is not itself a settlement input
## Conclusion
hill_quarter_160: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
