# Stage 02 — Daily generation and storage dynamics (manure pit (`pit`))

**Stage verdict:** Partially functional

## Scope
Verify dailyManureKg and the Night fill add mass by animal unit and persist across ticks.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `advanceManureStorageNight` is live via `finance-system.ts:53,147` and applies the pit capacity and overflow fine (`manure-storage.ts:450-472`) (source-verified).
- The Night fill reads `manureReconciliation(state).fillKg / facilityCount` (461) while the status read uses `dailyManureKg` (`tools/registry/manure-storage.ts:78`) — a dual generation authority — F-09 (source-verified).
- Both `herdManureKg` (347) and `manureReconciliation` (361) are live; the dated "dead helper" claim is stale (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** advanceManureStorageNight is live and the "dead helper" guardrail is stale.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Night fill live | engine/finance-system.ts:147; engine/manure-storage.ts#advanceManureStorageNight:450 | source-verified | yes |
| Single generation authority | engine/manure-storage.ts#advanceManureStorageNight:461 vs #dailyManureKg:419 | source-verified | no — F-09 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify dailyManureKg and the Night fill add mass by animal unit and persist across ticks.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-09 dual authority |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-09: Nightly manure fill reads the reconciliation helper rather than dailyManureKg; two helpers are in fact live

## Conclusion
manure pit (`pit`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
