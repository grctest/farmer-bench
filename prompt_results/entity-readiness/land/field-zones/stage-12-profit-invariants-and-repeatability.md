# Stage 12 — Profit, invariants and repeatability (field zones (spatial sub-field truth))

**Stage verdict:** Partially functional

## Scope
Reconcile a fixed-seed realism_v1 season across zones and a second season; report technical vs economic support.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `assertStateInvariants` is live across tick/phase boundaries; zone soils/histories persist in FieldState (source-verified).
- No fixed-seed `realism_v1` dispatcher probe was run; profitability is not established (source-verified/historical).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Invariants live | engine/state/invariants.ts#assertStateInvariants | source-verified | yes |
| 365-day zoned run | none — not re-probed | runtime-probed | not probed |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Reconcile a fixed-seed realism_v1 season across zones and a second season; report technical vs economic support.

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
- F-04: Field-level rotation quality is live, but per-zone rotation memory is never mirrored into the live penalty
- F-05: Zone roll-up factor remains a read-side summary (zone-to-NAV settlement is now live)
- F-06: Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Conclusion
field zones (spatial sub-field truth): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
