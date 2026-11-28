# Stage 07 — Spatial zones and per-zone truth (CRP-ready strip 35 (`crp_ready_strip_35`))

**Stage verdict:** Partially functional

## Scope
Verify zone bounds, persistence, per-zone read truth and the NAV roll-up.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `field-zones.ts#assertFieldZones` enforces `FIELD_ZONES_MIN=1`/`MAX=6`, yield 0–200 and acre tolerance 0.01 (27-36,76-162); `#buildFieldZonesFromSamples`/`#buildFieldZonesFromPlan` persist zones, soils and histories (source-verified).
- `zoneCropValues` is now live in `scoring.ts#cropAssetValues:1103` — zoned stands value NAV under `realism_v1`, null on standard (source-verified).
- `zoneBriefingAlerts` is live via `observe-views.ts:2914`; `fieldZonesYieldFactor`/`rollupZoneScalars` remain read-only in `describeManagementZoneSeam` (543-544) (source-verified).

## Now-fixed vs dated audits
- **FIXED (source-verified):** Zoned fields now reach NAV through per-zone stands.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Zone bounds/persistence | engine/field-zones.ts#assertFieldZones:76-162 | source-verified | yes |
| Zone NAV settlement | engine/scoring.ts#cropAssetValues:1103; realism/zone-nav.ts#zoneCropValues:20 | source-verified | yes — FIXED |
| Rollup factor settlement | engine/field-zones.ts#fieldZonesYieldFactor:170 | source-verified | no — read-only (F-05) |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify zone bounds, persistence, per-zone read truth and the NAV roll-up.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-05 roll-up factor is observation-only |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-05: Zone roll-up factor remains a read-side summary (zone-to-NAV settlement is now live)

## Conclusion
CRP-ready strip 35 (`crp_ready_strip_35`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
