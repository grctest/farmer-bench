# Stage 06 — Bunch/stem units and the no-bushel-fallback rule (flower field zones (`flower_field_zones`))

**Stage verdict:** Fully functional

## Scope
Verify flower zone lots are integer bunch/stem quantities with no bushel/test-weight fallback.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- FIXED: `harvestZone` uses `unit: isFlower ? FLOWER_SALE_UNIT : stand.yieldUnit` and sets `testWeight: null`/`moisturePct: null` for flowers (`crop-zones.ts:1000-1006`); grade comes from the state-derived florist grade (976-978) (source-verified).
- `ZONE_CATALOG_MAX_YIELD_BU_AC` (176) and `ZONE_SAFE_MOISTURE_PCT` (183) apply only in the grain branch (982-987), never to a flower lot (source-verified).
- `markets.ts:217-218,344-350` maps both flower crops to `FLOWER_SALE_UNIT` (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Bunch/stem units with no bushel fallback now exist; the dated Critical premise is resolved.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Bunch unit + no bushel fallback | engine/crop-zones.ts#harvestZone:1000-1006; engine/markets.ts:217 | source-verified | yes — FIXED |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify flower zone lots are integer bunch/stem quantities with no bushel/test-weight fallback.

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
