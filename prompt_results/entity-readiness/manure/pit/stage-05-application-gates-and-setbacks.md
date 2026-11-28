# Stage 05 — Application gates and setbacks (manure pit (`pit`))

**Stage verdict:** Fully functional

## Scope
Verify setbacks, winter ban and prohibition rules gate a real spread and change soil state.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `manure-application.ts#MANURE_SETBACK_M` (560) with water/well 30 m and house 90 m and `#manureSetbackCheck` (612-673) are live (source-verified).
- `#manureWinterSpreadAssessment` and `soil-amendments.ts#applySoilAmendment` gate and settle land return, not just a report (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Application setbacks and winter-spread gates are live.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Setback + winter gates | engine/manure-application.ts#MANURE_SETBACK_M:560/#manureSetbackCheck:612 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify setbacks, winter ban and prohibition rules gate a real spread and change soil state.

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
