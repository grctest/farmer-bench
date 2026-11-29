# Stage 3 — Suppression math and the live seam (`parasitic_wasp` re-run)

**Stage verdict:** Fully functional at settlement — stale read-only-helper claim resolved; doc labels remain drift.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | Advisory read: `beneficialFieldFactor` at `field-work.ts:511`; live read: `cropRelevantBeneficialSuppression` at `field-work.ts:1380`. | source-verified |
| Reachable | Both helpers are reached from public tools (`scout_field`, `release_beneficials`) and from settlement. | source-verified |
| Executed | Settlement calls `fieldPestSuppression` (`agronomy.ts:1148`) inside harvest quality computation (1120-1165). | source-verified |
| Effective | `beneficialSuppression` picks strongest efficacy among active releases targeting the pest (`beneficials.ts:350-364`) and returns `Math.max(0.4, round((1−efficacy)*1000)/1000)` (365-367) = max(0.4, 1−0.40) = 0.600. | source-verified |
| Observable | Advisory `scout_field` surfaces the same factor through quality; active view publishes it (`observe-alerts.ts:2079`). | source-verified |
| Settled | `fieldPestQuality#withBeneficials` reduces `(1−quality)*factor` (`agronomy.ts:586-587,605-607`); settlement consumes persisted field state. | source-verified |
| Repeatable | No release → factor exactly 1 (`beneficials.ts:365-366`), so baseline runs stay bit-identical. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| beneficialSuppression defined here | `beneficials.ts:345-368` | source-verified | Reproduces |
| Live seam reaches settlement | `agronomy.ts:440-452,1148-1165` | source-verified | Reproduces — stale claim resolved |
| Advisory helper is not settlement | `beneficials.ts:268-288; field-work.ts:511` | source-verified | Reproduces |
| Floor not cap | `beneficials.ts:287,367` | source-verified | Reproduces |
| Provisional band provenance visible | `beneficials.ts:221-229` | source-verified | Not exposed (BEN-07) |
| lat.md names correct helper | `lat.md/precision-agronomy.md:55` | source-verified | Doc drift (BEN-05) |

## Analysis

The prompt's stale claim is not repeated: `beneficialFieldFactor` is advisory, while settlement uses `cropRelevantBeneficialSuppression`/`beneficialSuppression`. Both apply the same floor formula, so the strongest active parasitic_wasp release multiplies remaining damage by max(0.4, 1−0.40) = 0.600. This is source-derived; no seeded harvest was executed.

## Findings carried by this stage

BEN-03, BEN-05, BEN-07
