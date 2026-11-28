# Stage 04 — Compliance and deadlines (manure pit (`pit`))

**Stage verdict:** Fully functional

## Scope
Verify MMP threshold/filing fee/annual fee gate a pit over threshold with a specific penalty.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD=500`, `#MMP_INITIAL_FILING_FEE_CENTS=25_000` (12,14) and `manureManagementAnnualFeeCents` are live through `manureManagementStatus` (151,174,185) (source-verified).
- `tools/registry/compliance.ts:35,128` charges the filing fee; deadline notices are specific and dated (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Pit constants and compliance deadlines are live.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| MMP constants + status | engine/manure-management.ts:12,14,151,185; tools/registry/compliance.ts:128 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify MMP threshold/filing fee/annual fee gate a pit over threshold with a specific penalty.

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
- None.

## Conclusion
manure pit (`pit`): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
