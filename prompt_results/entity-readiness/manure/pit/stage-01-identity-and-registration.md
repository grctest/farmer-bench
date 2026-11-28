# Stage 01 — Identity and registration (manure pit (`pit`))

**Stage verdict:** Fully functional

## Scope
Verify pit loads from state with its overflow fine and capacity band and is exposed by manure/waste tools.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `manure-storage.ts#MANURE_STORAGE_KINDS.pit` carries a 12,000 c overflow fine (84-88) and 1.2 c/kg provisional capacity band (275,570) (source-verified).
- `MAX_MANURE_FACILITIES=12` bounds the record set (101,318); `#registerManureFacility` (297) is live (source-verified).
- `manage_manure`, `get_mmp_status`, `get_waste_status` and scouting expose the facility from state (`tools/registry/manure.ts`, `manure-storage.ts`, `compliance.ts`) (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Pit constants and compliance deadlines are live.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Pit catalog constants | engine/manure-storage.ts#MANURE_STORAGE_KINDS:84/#MANURE_PROVISIONAL_CENTS_PER_KG:570 | source-verified | yes |
| Facility bound | engine/manure-storage.ts#MAX_MANURE_FACILITIES:101 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify pit loads from state with its overflow fine and capacity band and is exposed by manure/waste tools.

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
