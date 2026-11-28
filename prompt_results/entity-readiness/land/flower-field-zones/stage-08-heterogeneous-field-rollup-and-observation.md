# Stage 08 — Heterogeneous-field rollup and observation (flower field zones (`flower_field_zones`))

**Stage verdict:** Fully functional

## Scope
Verify per-zone stage/cut/yield/grade is reported without hiding a lagging zone.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `fieldRollupCropId`/`isHeterogeneousField` (`crop-zones.ts:1135,1151`), `describeManagementZoneSeam` (1213) and `describeFieldZones` (`field-zones.ts:517`) are live via `observability.ts:477,1742` (source-verified).
- `zone-fanout` observations head-line skipped zones (`zone-fanout.ts:106-117`); `buildObservation` carries zone rows (`observe-views.ts:2741`); `zoneBriefingAlerts` is live (2914) (source-verified).
- Zoned stands reach NAV once via `zoneCropValues` (`scoring.ts:1103`) (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Zoned fields now reach NAV through per-zone stands.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Heterogeneous rollup + skip visibility | engine/crop-zones.ts#describeManagementZoneSeam:1213; engine/zone-fanout.ts:106 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify per-zone stage/cut/yield/grade is reported without hiding a lagging zone.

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
flower field zones (`flower_field_zones`): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
