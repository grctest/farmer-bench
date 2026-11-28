# Stage 06 — Crop history and rotation memory (field history and rotation memory)

**Stage verdict:** Partially functional

## Scope
Verify four-season rotation memory changes the next crop and persists.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- Field-level continuous-corn/rotation effect is live via `crop-quality.ts#refinedRotationQualityFactor` in `agronomy.ts:1521`; legume N credit live via `crop-completion.ts:1679-1683` (source-verified).
- `rotationAcceptance` floor 0.7 / 0.12 gap / 0.04 per consecutive year capped 0.15 (`field-history.ts:107-157`) is live as a read; the dedicated `plantingRotationQuality`/`withPlantingHistoryQuality` and `rotationPenaltyForZone` helpers have no caller (source-verified). F-04.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Field rotation quality | engine/crop-quality.ts#refinedRotationQualityFactor:582; agronomy.ts:1521 | source-verified | yes |
| Dedicated quality helpers | engine/field-history.ts#plantingRotationQuality:549 (no caller) | source-verified | no — F-04 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify four-season rotation memory changes the next crop and persists.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-04 helper drift |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-04: Field-level rotation quality is live, but per-zone rotation memory is never mirrored into the live penalty

## Conclusion
field history and rotation memory: Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
