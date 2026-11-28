# Stage 07 — Spatial zones and per-zone truth (field zones (spatial sub-field truth))

**Stage verdict:** Partially functional

## Scope
Verify per-zone soil/yield/history state is committed and observable and reaches NAV.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- Bounds, builders and `zoneSoils`/`zoneHistories` persistence are live (`field-zones.ts:27-36,310-510`) (source-verified).
- `zoneCropValues` is live in `scoring.ts#cropAssetValues:1103` (zone→NAV FIXED); `zoneBriefingAlerts` is live via `observe-views.ts:2914` (source-verified).
- `fieldZonesYieldFactor`/`rollupZoneScalars` remain read-only in `describeManagementZoneSeam` (543-544) (source-verified). F-05.

## Now-fixed vs dated audits
- **FIXED (source-verified):** Zoned fields now reach NAV through per-zone stands.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Per-zone state committed | engine/field-zones.ts:455-510 | source-verified | yes |
| Zone NAV settlement | engine/scoring.ts#cropAssetValues:1103 | source-verified | yes — FIXED |
| Rollup factor settlement | engine/field-zones.ts#fieldZonesYieldFactor:170 | source-verified | no — F-05 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify per-zone soil/yield/history state is committed and observable and reaches NAV.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-05 rollup factor is observation-only |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-05: Zone roll-up factor remains a read-side summary (zone-to-NAV settlement is now live)

## Conclusion
field zones (spatial sub-field truth): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
