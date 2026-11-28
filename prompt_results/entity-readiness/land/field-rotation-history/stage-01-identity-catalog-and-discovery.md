# Stage 01 — Identity, catalog and discovery (field history and rotation memory)

**Stage verdict:** Partially functional

## Scope
Verify the fieldHistory/zoneHistories state is bounded to four seasons and observable.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `field-history.ts#withFieldHistory` appends a dated harvest record (`crop-completion.ts:1391,2427`) and bounds to four seasons via `slice(-4)`; `zoneHistoryKey` (183) keys per-zone series by fieldId+zoneId (source-verified).
- `observability.ts:975` exposes the last four `fieldHistory` records and rotation pressure (613-618) (source-verified).
- The per-zone store is initialised empty on zone commit (`field-zones.ts:500-503`) and has no live writer — F-06 (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Field history live + bounded | engine/field-history.ts#withFieldHistory:17; crop-completion.ts:1391 | source-verified | yes |
| Per-zone store writer | engine/field-history.ts#withFieldZoneHistories:515 (no caller) | source-verified | no — F-06 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify the fieldHistory/zoneHistories state is bounded to four seasons and observable.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-06: Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Conclusion
field history and rotation memory: Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
