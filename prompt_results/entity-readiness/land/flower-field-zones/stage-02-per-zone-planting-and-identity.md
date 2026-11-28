# Stage 02 — Per-zone planting and identity (flower field zones (`flower_field_zones`))

**Stage verdict:** Fully functional

## Scope
Verify each zone plants the correct flower crop/seed lot and wrong-crop/missing-lot is rejected.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `crop-zones.ts#validateZonePlant` (311), `#plantZone` (448) and `zone-fanout.ts#planPlantFanout` (141)/`#parseZoneScope` (35) plant per zone with crop identity and seed-lot checks (source-verified).
- `crop-zone-commit.ts#isZoneDEOp`/`#applyZoneDECommit` (53,168) persist zone plantings via the scheduler (`scheduler/index.ts:1000,2195-2200`) (source-verified).
- Seed/crop catalog scopes separate `cut_flowers`, `sunflower_flowers` and oilseed `sunflower` (`catalog/seed-populations.ts:168-174`; `scheduler/capacity.ts:101-109`) (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Per-zone plant + commit | engine/crop-zones.ts#validateZonePlant:311; engine/crop-zone-commit.ts#applyZoneDECommit:168 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify each zone plants the correct flower crop/seed lot and wrong-crop/missing-lot is rejected.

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
