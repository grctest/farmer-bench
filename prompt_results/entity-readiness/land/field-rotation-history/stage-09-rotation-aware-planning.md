# Stage 09 — Rotation-aware planning (field history and rotation memory)

**Stage verdict:** Partially functional

## Scope
Verify rotation factors are surfaced before a planting work order is accepted.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `registry-work-order-planting.ts:227-242` derives `rotationIntervalYears`, `yearsSinceHere`, `diseaseIntervalInoculum` and pushes a `rotation_interval_short` warning — priced free will, not a refusal (source-verified).
- `get_field_status` exposes the last four history records (`observability.ts:975`) (source-verified).
- The dedicated quality helpers have no caller, so no state-derived quality penalty is applied at planting; effect is advisory at order time (F-04) (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Rotation warning at planting | tools/registry-work-order-planting.ts:227-242 | source-verified | yes — advisory |
| State quality penalty at planting | engine/field-history.ts#withPlantingHistoryQuality:571 (no caller) | source-verified | no — F-04 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify rotation factors are surfaced before a planting work order is accepted.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-04 planting-time penalty advisory |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-04: Field-level rotation quality is live, but per-zone rotation memory is never mirrored into the live penalty

## Conclusion
field history and rotation memory: Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
