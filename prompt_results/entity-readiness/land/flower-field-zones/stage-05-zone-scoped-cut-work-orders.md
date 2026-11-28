# Stage 05 — Zone-scoped cut work orders (flower field zones (`flower_field_zones`))

**Stage verdict:** Partially functional

## Scope
Verify cut work orders are per zone with a qualified cutter/crew and a bloom-window gate.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `planHarvestFanout` (190-244) and `parseZoneScope` (35) split zones into harvestable vs skipped; `zone-fanout` observations head-line skips (source-verified).
- `scheduler/machine-capability.ts:690` gates flower harvest on a bound `flower_cutter` with crop scope; `scheduler/capacity.ts:100-109` carries flower crew capacity (source-verified).
- BUT `WORK_ORDER_OPERATIONS` (`work-orders.ts:16-45`) has no `cut_flowers` operation and `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:234-254`) maps harvest to machine_operator — F-08 (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Flower cutter equipment gate | engine/scheduler/machine-capability.ts:690 | source-verified | yes |
| Flower-cut work-order op | engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16 (no cut_flowers) | source-verified | no — F-08 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify cut work orders are per zone with a qualified cutter/crew and a bloom-window gate.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PARTIAL | F-08 no cut_flowers operation |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PARTIAL | F-08 no dedicated crew specialty |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-08: No flower-cut work-order operation or dedicated crew specialty binding

## Conclusion
flower field zones (`flower_field_zones`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
