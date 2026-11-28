# Stage 06 — Crop history and rotation memory (field zones (spatial sub-field truth))

**Stage verdict:** Partially functional

## Scope
Verify per-zone history persists across seasons and actually changes the next stand.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- Field-level rotation quality is live via `crop-quality.ts#refinedRotationQualityFactor` (`agronomy.ts:1521`) reading harvest-written `fieldHistory` (source-verified).
- Per-zone history is written inline as `zone.priorCropHistory` (`crop-zones.ts:1034-1041`) but the shared mirror `withFieldZoneHistories` has no caller, so `zonedRotationPenaltyFactor` (`agronomy.ts:1525`) reads an empty `field.zoneHistories` and returns 1 (source-verified). F-04/F-06.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Field-level rotation quality | engine/crop-quality.ts#refinedRotationQualityFactor:582; agronomy.ts:1521 | source-verified | yes |
| Per-zone rotation effect | engine/agronomy.ts#zonedRotationPenaltyFactor:1525 (empty mirror) | source-verified | no — F-04/F-06 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify per-zone history persists across seasons and actually changes the next stand.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | per-zone history not mirrored into the live penalty |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PARTIAL | per-zone bounded store helper-only |

## Linked findings
- F-04: Field-level rotation quality is live, but per-zone rotation memory is never mirrored into the live penalty
- F-06: Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Conclusion
field zones (spatial sub-field truth): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
