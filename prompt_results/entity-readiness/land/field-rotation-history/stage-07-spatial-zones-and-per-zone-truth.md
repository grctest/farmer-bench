# Stage 07 — Spatial zones and per-zone truth (field history and rotation memory)

**Stage verdict:** Partially functional

## Scope
Verify zone histories are committed and observable and absent zone keys stay bit-identical.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- Zones/bounds/builders are live (`field-zones.ts:27-36,310-510`) and `zoneBriefingAlerts` is live (`observe-views.ts:2914`) (source-verified).
- Zone→NAV is live via `zoneCropValues` (`scoring.ts:1103`) but rollup scalars are read-only (F-05) and the per-zone history mirror is unwired (F-06) (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Zoned fields now reach NAV through per-zone stands.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Zone NAV settlement | engine/scoring.ts#cropAssetValues:1103 | source-verified | yes — FIXED |
| Zone history mirror | engine/field-history.ts#withFieldZoneHistories:515 (no caller) | source-verified | no — F-06 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify zone histories are committed and observable and absent zone keys stay bit-identical.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-05/F-06 |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-05: Zone roll-up factor remains a read-side summary (zone-to-NAV settlement is now live)
- F-06: Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Conclusion
field history and rotation memory: Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
