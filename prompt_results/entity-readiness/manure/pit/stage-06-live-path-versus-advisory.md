# Stage 06 — Live path versus advisory (manure pit (`pit`))

**Stage verdict:** Partially functional

## Scope
Distinguish the live Night path from genuinely advisory helpers.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `advanceManureStorageNight` is a real Night caller (`finance-system.ts:147`) that moves the pit balance (source-verified).
- Both `waste-system.ts#manureStorageSafe` (live at `tools/registry/manure.ts:595`) and `manure-storage.ts#manureReconciliation` have production callers — the prompt guardrail expecting no callers is stale (source-verified).
- Residual: `dailyManureKg` is a display projection while Night uses `manureReconciliation` — F-09 (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** advanceManureStorageNight is live and the "dead helper" guardrail is stale.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Night caller | engine/finance-system.ts:147 | source-verified | yes |
| Live helpers | engine/waste-system.ts#manureStorageSafe; tools/registry/manure.ts:595 | source-verified | yes — FIXED |
| One generation authority | engine/manure-storage.ts:461 vs :419 | source-verified | no — F-09 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Distinguish the live Night path from genuinely advisory helpers.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-09 |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-09: Nightly manure fill reads the reconciliation helper rather than dailyManureKg; two helpers are in fact live

## Conclusion
manure pit (`pit`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
