# Stage 09 — Rotation memory and repeat seasons (flower field zones (`flower_field_zones`))

**Stage verdict:** Partially functional

## Scope
Verify per-zone flower history and soil state carry into the next crop/season with stand telemetry.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `withStandTelemetry`/`CropStandTelemetry` (`crop-zones.ts:1376,1396`) are live via `agronomy.ts:1545`; cut counters persist on stands (source-verified).
- F-07: only the final flower cut writes `priorCropHistory` (1031), so intermediate cuts leave no rotation record (source-verified).
- F-06: the shared `withFieldZoneHistories`/`appendZoneHistory` helpers have no production caller, so `field.zoneHistories` stays empty (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Stand telemetry live | engine/crop-zones.ts#withStandTelemetry:1396; agronomy.ts:1545 | source-verified | yes |
| Per-cut rotation history | engine/crop-zones.ts#harvestZone:1031 (skipped non-final) | source-verified | no — F-07/F-06 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify per-zone flower history and soil state carry into the next crop/season with stand telemetry.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PARTIAL | F-07/F-06 |

## Linked findings
- F-07: Flower-zone cut lots reuse one id across cuts; no per-cut history and no enforced four-cut parity
- F-06: Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Conclusion
flower field zones (`flower_field_zones`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
