# Stage 07 — Per-zone quality and unique lot IDs (flower field zones (`flower_field_zones`))

**Stage verdict:** Partially functional

## Scope
Verify each cut mints a unique lot id encoding zone/cut and keeps grade provenance.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `flower-quality.ts` derives florist grade from persisted stem quality; `harvestZone` stores an immutable `storageQuality` snapshot with grade (`crop-zones.ts:963-972,977`) (source-verified).
- BUT `lotId = L-${fieldId}-${zoneId}-${cropId}` (995) omits the cut ordinal and `ZoneCommodityLot` (1020-1024) has no cut field — F-07 (source-verified).
- `appendZoneHistory` is skipped for non-final cuts (1031), so per-cut history and grade provenance are lost — F-07 (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Florist grade snapshot | engine/crop-zones.ts#harvestZone:963-978; engine/flower-quality.ts#flowerGrade | source-verified | yes |
| Unique per-cut lot id | engine/crop-zones.ts#harvestZone:995 | source-verified | no — F-07 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify each cut mints a unique lot id encoding zone/cut and keeps grade provenance.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-07 grade provenance lost across cuts |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PARTIAL | F-07 duplicate lot ids |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-07: Flower-zone cut lots reuse one id across cuts; no per-cut history and no enforced four-cut parity

## Conclusion
flower field zones (`flower_field_zones`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
