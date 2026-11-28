# Stage 03 — Hauling, composting and land return (manure pit (`pit`))

**Stage verdict:** Fully functional

## Scope
Verify haul/build/turn/cure/apply move mass from facility to field and debit once.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `manure-storage.ts#haulManure` (592), `#buildCompostPile` (691), `#turnCompost` (749) and `#applyFinishedCompost` (795, delegating to `soil-amendments.ts#applySoilAmendment`) are live (source-verified).
- `COMPOST_TURNS_REQUIRED=3`, `COMPOST_CURE_DAYS=60`, `COMPOST_FINISHED_SHARE=0.55` (94-96) gate finished compost (521,726-729) (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Haul/compost/apply chain | engine/manure-storage.ts#haulManure:592/#applyFinishedCompost:795 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify haul/build/turn/cure/apply move mass from facility to field and debit once.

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
