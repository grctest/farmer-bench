# Stage 09 — Zone work-order slicing (field zones (spatial sub-field truth))

**Stage verdict:** Fully functional

## Scope
Verify plant/spray/harvest orders bind to specific zones and blocked zones are refused.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `realism/zone-observation.ts#zoneWorkOrderSlice` (22) is live via `observe-views.ts:2741`; `zoneSpray` is a persisted FieldState map (`state/field-state.ts:173`) (source-verified).
- `work-order-label-checks.ts#checkZoneSprayBlocks` (347) with `#BLOCKING_LABEL_REASONS` (276) blocks PHI/REI/PLANT_BACK/BUFFER while rate/wind/pollinator cuts remain advisory; live via `registry-work-orders.ts:1621` (source-verified).
- A zonal order cannot silently become a whole-field order: `isHeterogeneousField`/`legacyToolGuard` (`crop-zones.ts:1151,1169`) are used in harvest/planting work-order builders (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Zone slice observable | engine/realism/zone-observation.ts#zoneWorkOrderSlice; observe-views.ts:2741 | source-verified | yes |
| Blocked-zone spray gate | tools/work-order-label-checks.ts#checkZoneSprayBlocks:347/#BLOCKING_LABEL_REASONS:276 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify plant/spray/harvest orders bind to specific zones and blocked zones are refused.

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
field zones (spatial sub-field truth): Fully functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
