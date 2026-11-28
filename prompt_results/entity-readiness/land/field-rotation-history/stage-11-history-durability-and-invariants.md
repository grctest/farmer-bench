# Stage 11 — History durability and invariants (field history and rotation memory)

**Stage verdict:** Partially functional

## Scope
Verify field/zone history stays consistent and assertStateInvariants rejects bad entries.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `assertStateInvariants` is live but contains no `fieldHistory`/`zoneHistories` check, so it cannot reject an out-of-order or duplicated entry (source-verified). F-06.
- `withFieldHistory` bounds field history to four seasons; per-zone merge and dedup helpers are unwired (source-verified). F-06.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| History invariant check | engine/state/invariants.ts#assertStateInvariants (no history check) | source-verified | no — F-06 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify field/zone history stays consistent and assertStateInvariants rejects bad entries.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PARTIAL | F-06 |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-06: Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Conclusion
field history and rotation memory: Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
