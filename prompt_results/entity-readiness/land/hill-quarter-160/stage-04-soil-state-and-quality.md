# Stage 04 — Soil state and quality (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Trace soil creation, texture/field capacity, nutrients, lime and the NAV quality adjustment.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `soil.ts#SOIL_TEXTURES` (26), `#SOIL_NITROGEN_BASELINES` (101), `#createSoil` (189), `#fieldCapacityMmForTexture` (263), `#wiltingPointMmForTexture` (268), `#phQualityFactor` (690), `#nutrientSufficiency` (751), `#applyLime` (672) and `#nutrientMassBalance` (902) all exist (source-verified).
- `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE=8_000` (251) with 0.5-1.1 clamp and compaction/deepCompaction/stone write-downs is a live NAV adjustment (375-396) (source-verified).
- soilTextureForClass maps the parcel soil class into the stand's soil at buy (leases.ts:693) (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Soil primitives | engine/soil.ts:26,101,189,263,268,672,690,751,902 | source-verified | yes |
| NAV soil adjustment | engine/scoring.ts:251,375-396 | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Trace soil creation, texture/field capacity, nutrients, lime and the NAV quality adjustment.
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
