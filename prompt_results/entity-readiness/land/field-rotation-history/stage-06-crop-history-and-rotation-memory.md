# Stage 06 — Crop history and rotation memory (field `fieldHistory`/`zoneHistories` (four-season bound))
**Stage verdict:** Partially functional
## Scope
rotationAcceptance, diversity, legume credit.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `rotationAcceptance`, `rotationDiversityIndex`, `yearsSinceHistoryCrop` exist; `rotationAcceptance` is consumed by crop-zones.ts:1113 (source-verified).
- `plantingRotationQuality` -> `withPlantingHistoryQuality` has no live caller (F-04) (source-verified).
- land-water.md:53 describes history helpers as 'advisory readers, not settlement authorities' (committed-artifact).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Acceptance live | engine/crop-zones.ts:1113 | source-verified | yes |
| Quality chain dead | field-history.ts#withPlantingHistoryQuality | source-verified | F-04 |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: rotationAcceptance, diversity, legume credit.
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
- F-04: Rotation-quality helper chain has no live caller
- F-10: Dated audit findings in these folders assert dead helpers and missing observation that current source disproves
## Conclusion
field `fieldHistory`/`zoneHistories` (four-season bound): Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
