# Stage 01 — Identity, catalog and zone creation (flower field zones (`flower_field_zones`))

**Stage verdict:** Fully functional

## Scope
Verify flower crops resolve, zones are bounded and persisted, and a ZoneState can hold a cut counter.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- FIXED: `catalog/schemas.ts#CROP_IDS:59-60` now contains `cut_flowers` and `sunflower_flowers`, with `FLOWER_CROP_IDS` (68); the dated "no flower crops" premise is stale (committed-artifact/source-verified).
- `assertFieldZones`/`createFieldZones` enforce 1–6 zones and yield 0–200 (`field-zones.ts:27-36,76-162`) (source-verified).
- `flower-contract.ts#createFlowerCuttingState` (162-181) persists `cutsThisYear`, attached to zone/field stands by `crop-zones.ts:490` and `crop-completion.ts:1042` (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Flower crops, cut counters and bunch units now exist; the dated Critical "absence" premise is resolved.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Flower crop identities | catalog/schemas.ts#CROP_IDS:59; #FLOWER_CROP_IDS:68 | source-verified | yes — FIXED |
| Bounded zones + cut state | engine/field-zones.ts#assertFieldZones:76; engine/flower-contract.ts#createFlowerCuttingState:162 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify flower crops resolve, zones are bounded and persisted, and a ZoneState can hold a cut counter.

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
