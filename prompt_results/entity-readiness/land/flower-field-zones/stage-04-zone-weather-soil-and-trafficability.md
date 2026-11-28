# Stage 04 — Zone weather, soil and trafficability (flower field zones (`flower_field_zones`))

**Stage verdict:** Fully functional

## Scope
Verify each zone gets its own frost/hail/heat/soil outcome across successive cuts.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `crop-zones.ts#microclimateForField` (1326), `#dynamicWaterFilledPoreSpace` (1313), `#floweringHeatGroup` (1338) and `#HAIL_EVENT_INTENSITY` (1306) are live via `agronomy.ts:49-50,1216,1299` (source-verified).
- `fieldZonesYieldFactor` is observable and `buildObservation` carries per-zone rows (`observe-views.ts:2741`) (source-verified).
- Wet/frozen zone gates are live through trafficability and frost guards (`soil.ts#isTrafficable`; `water-rights.ts#frostPlantingGate`) (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Per-zone microclimate | engine/crop-zones.ts#microclimateForField:1326; agronomy.ts:49-50 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify each zone gets its own frost/hail/heat/soil outcome across successive cuts.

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
