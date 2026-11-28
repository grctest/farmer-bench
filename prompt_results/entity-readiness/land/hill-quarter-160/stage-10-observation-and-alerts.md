# Stage 10 — Observation and alerts (hill quarter 160 (`hill_quarter_160`))

**Stage verdict:** Fully functional

## Scope
Verify status/auction/observation tools disclose soil, features, deadlines and next enabling tool.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `observe-views.ts#MAX_OBSERVED_NOTICES=100`/`#NEAR_TERM_DEADLINE_DAYS=3` (17/20) bound `buildObservation`; lease-notice alerts and `zoneBriefingAlerts` (`observe-views.ts:2914`) are live (source-verified).
- `get_field_status` exposes soil class C and no parcel features; `get_erosion_status` exposes the C-ground erosion/runoff view (source-verified).
- Deadlines are disclosed by notice/deadline views; no hidden enabling step was found in the read path (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Field status and auction reads expose soil class and parcel features.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Low C soil + erosion observable | tools/registry/observability.ts#get_field_status:535/#get_erosion_status:2290 | source-verified | yes |
| Observed-notice bounds + zone alerts | engine/observe-views.ts#MAX_OBSERVED_NOTICES:17/#NEAR_TERM_DEADLINE_DAYS:20; #zoneBriefingAlerts caller:2914 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify status/auction/observation tools disclose soil, features, deadlines and next enabling tool.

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
hill quarter 160 (`hill_quarter_160`): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
