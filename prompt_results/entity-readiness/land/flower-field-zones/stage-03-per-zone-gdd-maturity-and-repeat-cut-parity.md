# Stage 03 — Per-zone GDD, maturity and repeat-cut parity (flower field zones (`flower_field_zones`))

**Stage verdict:** Partially functional

## Scope
Verify each zone advances through Celsius GDD and cut counters advance with documented parity.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `advanceZoneTick`/`advanceAllZones` (`crop-zones.ts:594,637`) are live via `agronomy.ts:1570`; `#isZoneMature` (645) and `#remainingSeasonGdd` (707) gate cuts (source-verified).
- A `cutsThisYear` counter is persisted and incremented per cut (`crop-zones.ts:1068-1071`) (source-verified).
- BUT `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C` (130-165) have no flower entries, so flower zones use the 1200/10 fallback (480-481,824) — F-11 (source-verified).
- No four-cut parity rule: `planHarvestFanout` (190-244) emits per-zone ok/skip lines and `harvestZone` only writes history on the final cut (1031), so zones can diverge — F-07 (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Per-zone GDD advance | engine/crop-zones.ts#advanceAllZones:637; agronomy.ts:1570 | source-verified | yes |
| Flower GDD target | engine/crop-zones.ts#ZONE_GDD_TARGETS:130 (no flowers) | source-verified | no — F-11 |
| Four-cut parity | engine/zone-fanout.ts#planHarvestFanout:190; crop-zones.ts:1031 | source-verified | no — F-07 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify each zone advances through Celsius GDD and cut counters advance with documented parity.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-07 parity + F-11 GDD fallback |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PARTIAL | F-07 |

## Linked findings
- F-07: Flower-zone cut lots reuse one id across cuts; no per-cut history and no enforced four-cut parity
- F-11: Flower zones fall back to a generic 1200 GDD / 10 °C base instead of published per-crop bloom targets

## Conclusion
flower field zones (`flower_field_zones`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
