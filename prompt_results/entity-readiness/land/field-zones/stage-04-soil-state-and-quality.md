# Stage 04 — Soil state and quality (per-field `zones` state (1-6 management zones))
**Stage verdict:** Partially functional
## Scope
Per-zone soil and NAV quality adjustment.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `soil.ts#SOIL_TEXTURES` (26), `#SOIL_NITROGEN_BASELINES` (101), `#createSoil` (189), `#phQualityFactor` (690), `#nutrientSufficiency` (751), `#applyLime` (672) and `#nutrientMassBalance` (902) exist (source-verified).
- `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE=8_000` (251) with 0.5-1.1 clamp and compaction/deep/stone write-downs is a live NAV adjustment (375-396) (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Stage mechanic | see claim verification and verification.md | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Per-zone soil and NAV quality adjustment.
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
- F-05: Zone roll-up factor is published in a read view but is not itself a settlement input
- F-04: Rotation-quality helper chain has no live caller
- F-10: Dated audit findings in these folders assert dead helpers and missing observation that current source disproves
## Conclusion
per-field `zones` state (1-6 management zones): Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
