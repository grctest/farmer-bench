# Stage 11 — Zonal settlement and NAV (field zones (spatial sub-field truth))

**Stage verdict:** Partially functional

## Scope
Verify zone yield/quality roll into the field lot and NAV without double-counting; standard stays bit-identical.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `scoring.ts#cropAssetValues:1103` sums zoned stands via `zoneCropValues`, no double count against the field stand, null on zone-less fields (source-verified).
- `fieldZonesYieldFactor`/`rollupZoneScalars` are consumed only by `describeManagementZoneSeam` (543-544), so the published roll-up factor is a read-side summary, not a valuation input (source-verified). F-05.

## Now-fixed vs dated audits
- **FIXED (source-verified):** Zoned fields now reach NAV through per-zone stands.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Zone crop value in NAV | engine/scoring.ts#cropAssetValues:1103; realism/zone-nav.ts#zoneCropValues:20 | source-verified | yes — FIXED |
| Rollup factor in NAV | engine/field-zones.ts#fieldZonesYieldFactor:170 | source-verified | no — F-05 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify zone yield/quality roll into the field lot and NAV without double-counting; standard stays bit-identical.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-05 rollup factor is observation-only |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-05: Zone roll-up factor remains a read-side summary (zone-to-NAV settlement is now live)

## Conclusion
field zones (spatial sub-field truth): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
