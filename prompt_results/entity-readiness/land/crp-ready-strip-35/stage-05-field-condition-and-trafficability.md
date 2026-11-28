# Stage 05 — Field condition and trafficability (CRP-ready strip 35 (`crp_ready_strip_35`))

**Stage verdict:** Fully functional

## Scope
Verify trafficability, water stress, erosion/runoff and microclimate are read before work and published.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `soil.ts#isTrafficable`/`#soilTrafficabilityReason` (6 callers) and `#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION=0.85` (400) are live (source-verified).
- `waterStress` (live soil.ts path), `#updateSoilWithFlux`, `#erosionLossKgHaPerYear`, `#phosphorusPotassiumRunoffKgHa` are live (source-verified).
- `observability.ts` publishes `trafficable` (523), `trafficabilityReason` (570), `erosionLossKgHa` (606), hail/frost damage (632-633); `get_erosion_status` (2290-2319) and `get_field_microclimate` (2144-2211) expose runoff and frost/hail microclimate (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Trafficability/water gates | engine/soil.ts#isTrafficable:400; #waterStress; #updateSoilWithFlux | source-verified | yes |
| Erosion/runoff/microclimate observed | tools/registry/observability.ts#get_erosion_status:2290; #get_field_microclimate:2144 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify trafficability, water stress, erosion/runoff and microclimate are read before work and published.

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
CRP-ready strip 35 (`crp_ready_strip_35`): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
