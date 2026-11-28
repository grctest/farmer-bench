# Stage 06 — Crop history and rotation memory (CRP-ready strip 35 (`crp_ready_strip_35`))

**Stage verdict:** Partially functional

## Scope
Verify four-season history persistence and whether rotation quality/penalty changes the next crop.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `field-history.ts#withFieldHistory` is live at harvest (`crop-completion.ts:1391,2427`), bounded to four seasons; `#cropHistorySequence`/`#yearsSinceHistoryCrop` (65/73) and `#rotationAcceptance` (107-157) are live reads (source-verified).
- Field-level rotation quality IS live: `crop-quality.ts#refinedRotationQualityFactor` feeds stand `managementQuality` (`agronomy.ts:1521`), and legume N credit is live for soybean (`crop-completion.ts:1679-1683`) (source-verified).
- `observability.ts:975` exposes the last four `fieldHistory` records; `rotationPathogenPressure` is derived from history (613-618) (source-verified).
- Per-zone rotation penalty is inert: `zonedRotationPenaltyFactor` (`agronomy.ts:1525`) reads `field.zoneHistories`, but the mirror helper `withFieldZoneHistories` and `appendZoneHistory`/`rotationPenaltyForZone` have no production caller; `harvestZone` writes only inline `zone.priorCropHistory` (1034-1041) (source-verified). F-04.

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| History write + bound | engine/field-history.ts#withFieldHistory:17; crop-completion.ts:1391,2427 | source-verified | yes |
| Field rotation quality to stand | engine/crop-quality.ts#refinedRotationQualityFactor:582; agronomy.ts:1521 | source-verified | yes |
| Per-zone rotation penalty | engine/agronomy.ts#zonedRotationPenaltyFactor:1525 (empty zoneHistories store) | source-verified | no — F-04 |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify four-season history persistence and whether rotation quality/penalty changes the next crop.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PARTIAL | F-04 per-zone rotation memory not mirrored into live penalty |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PARTIAL | F-04 |

## Linked findings
- F-04: Field-level rotation quality is live, but per-zone rotation memory is never mirrored into the live penalty

## Conclusion
CRP-ready strip 35 (`crp_ready_strip_35`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
