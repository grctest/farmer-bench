# Stage 10 — Failure modes and recovery (flower field zones (`flower_field_zones`))

**Stage verdict:** Partially functional

## Scope
Force each guard and verify specific, non-destructive rejection with a disclosed next tool.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- Zone count/yield/acre guards (`assertFieldZones:79-163`), wrong crop/missing quality (`harvestZone:922-934`), maturity/PHI (`906-915`) and `ZONE_FAILED` (901) reject with specific codes (source-verified).
- Flower quality missing is `FLOWER_QUALITY_MISSING` (926/931); non-flower moisture/test-weight fallback is gated to the grain branch (982-987) (source-verified).
- F-07: no unique-id guard exists for `lotId`, so a duplicate/forged lot id is not rejected (source-verified). F-08: no cut work-order op means queued flower cuts have no dedicated activation path (source-verified).
- `assertStateInvariants` validates `cutsThisYear` bounds (`invariants.ts:932-934`) but no history-order/duplicate check (F-06) (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Zone/crop/maturity guards | engine/crop-zones.ts#harvestZone:901-934; field-zones.ts:79-163 | source-verified | yes |
| Duplicate lot-id guard | engine/crop-zones.ts#harvestZone:995 (none) | source-verified | no — F-07 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Force each guard and verify specific, non-destructive rejection with a disclosed next tool.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PARTIAL | F-07/F-08 |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-07: Flower-zone cut lots reuse one id across cuts; no per-cut history and no enforced four-cut parity
- F-08: No flower-cut work-order operation or dedicated crew specialty binding
- F-06: Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Conclusion
flower field zones (`flower_field_zones`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
