# Stage 11 — Profit, invariants and repeatability (flower field zones (`flower_field_zones`))

**Stage verdict:** Partially functional

## Scope
Reconcile a fixed-seed zoned flower year and a second season; report technical vs economic support.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- Per-zone flower lots and grade snapshots settle through the normal inventory/market/ledger chain and zoned NAV is live via `zoneCropValues` (source-verified).
- No fixed-seed 365-day flower-zone run was probed; cut parity/lot identity (F-07), cut work orders (F-08) and flower GDD targets (F-11) remain open; profitability not established (source-verified/historical).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Zone lot settlement | engine/crop-zones.ts#harvestZone:996-1024; engine/scoring.ts#cropAssetValues:1103 | source-verified | yes |
| 365-day flower-zone run | none — not re-probed | runtime-probed | not probed |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Reconcile a fixed-seed zoned flower year and a second season; report technical vs economic support.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | NOT VERIFIED | no runtime probe; economics not established |

## Linked findings
- F-07: Flower-zone cut lots reuse one id across cuts; no per-cut history and no enforced four-cut parity
- F-08: No flower-cut work-order operation or dedicated crew specialty binding
- F-11: Flower zones fall back to a generic 1200 GDD / 10 °C base instead of published per-crop bloom targets
- F-06: Per-zone history helpers are unwired and no invariant rejects duplicate/out-of-order history

## Conclusion
flower field zones (`flower_field_zones`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
