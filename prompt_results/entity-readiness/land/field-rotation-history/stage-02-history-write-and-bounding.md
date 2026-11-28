# Stage 02 — History write and bounding (field history and rotation memory)

**Stage verdict:** Partially functional

## Scope
Verify one entry per harvest, per-zone rollup without duplication, and a fifth season dropping the oldest.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- Field-level writes are live and bounded (`withFieldHistory`, `slice(-4)`) (source-verified).
- `#withFieldAndZoneHistory`/`#withZonedHistory`/`#withFieldZoneHistories`/`#mergeFieldZoneHistoriesToField` have no production callers; `harvestZone` writes inline `zone.priorCropHistory` instead (source-verified). F-06.
- `#withFieldHistoryOncePerCropYear` (55) is also unwired, so duplicate-harvest protection is helper-only (source-verified). F-06.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Per-zone history merge live | engine/field-history.ts#mergeFieldZoneHistoriesToField:275 (no caller) | source-verified | no — F-06 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify one entry per harvest, per-zone rollup without duplication, and a fifth season dropping the oldest.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-06 per-zone helpers unwired |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PARTIAL | F-06 no live dedup guard |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-06: Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Conclusion
field history and rotation memory: Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
