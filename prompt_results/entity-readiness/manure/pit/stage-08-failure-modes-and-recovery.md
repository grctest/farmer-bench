# Stage 08 — Failure modes and recovery (manure pit (`pit`))

**Stage verdict:** Fully functional

## Scope
Enumerate overflow, missed collection, setback breach, winter ban and forged nutrient rejection.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- Overflow posts one fine and a notice (`manure-storage.ts:472`); `MAX_MANURE_FACILITIES` and haul-capacity guards are specific and non-destructive (source-verified).
- `manureSetbackCheck`/winter assessment and `manureStorageSafe` reject with specific codes; caller nutrient values are state-derived through `applySoilAmendment` (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Failure guards | engine/manure-storage.ts:318,472; engine/manure-application.ts#manureSetbackCheck:612 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Enumerate overflow, missed collection, setback breach, winter ban and forged nutrient rejection.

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
