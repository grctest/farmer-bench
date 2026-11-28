# Stage 09 — Profit, invariants and repeatability (manure pit (`pit`))

**Stage verdict:** Partially functional

## Scope
Reconcile a fixed-seed pit year and a second season; report technical vs economic support.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- Mass, cash and notices survive the tick via `tick.ts#runTick`, `ledger.ts#postLedgerEntry` and `assertStateInvariants` (source-verified).
- No fixed-seed 365-day probe was run; the dual generation authority (F-09) is open; profitability not established (source-verified/historical).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Invariants live | engine/state/invariants.ts#assertStateInvariants; engine/tick.ts#runTick | source-verified | yes |
| 365-day pit run | none — not re-probed | runtime-probed | not probed |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Reconcile a fixed-seed pit year and a second season; report technical vs economic support.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | NOT VERIFIED | no runtime probe; economics not established |

## Linked findings
- F-09: Nightly manure fill reads the reconciliation helper rather than dailyManureKg; two helpers are in fact live

## Conclusion
manure pit (`pit`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
