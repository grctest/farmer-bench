# Stage 5 — Expiry and repeatability (`predatory_mite` re-run)

**Stage verdict:** Fully functional at source — deterministic window and active-only cap; expiry has no explicit rejection code.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | Window and active predicate are source constants (`beneficials.ts:66,78-87`). | source-verified |
| Reachable | Cap counts only active records (`beneficials.ts:137-143`). | source-verified |
| Executed | Window `untilDay = min(365, day+28)` (`beneficials.ts:172`); no tick-time mutation. | source-verified |
| Effective | `isActiveBeneficialRelease` requires same yearIndex and day within [releasedDay, untilDay] (82-86). | source-verified |
| Observable | `activeBeneficialReleaseView` filters expired rows and reports daysRemaining (`beneficials.ts:246-263`). | source-verified |
| Settled | Expired rows cannot consume the cap; `invariants-extra.ts:410-412` checks active count. | source-verified |
| Repeatable | `runTick` (`tick.ts:80-106`) does not prune `field.beneficials`; a year boundary makes prior-year rows inactive (winter kill). | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| 28-day deterministic expiry | `beneficials.ts:82-86,172` | source-verified | Reproduces |
| Strongest active release drives factor | `beneficials.ts:354-367` | source-verified | Reproduces |
| Floor not cap | `beneficials.ts:287,367` | source-verified | Reproduces |
| Release list survives tick/year boundary | `beneficials.ts:189; tick.ts:80-106` | source-verified | Reproduces |
| Expired row pruned on next release | `beneficials.ts:189` | source-verified | History gap (BEN-06) |

## Analysis

No explicit "expired release" rejection code exists: an expired release is simply inactive and omitted from views. This is non-destructive and recoverable, but an agent cannot query a rejection code for it. The floor at 0.4 does not bind for this entity (efficacy 0.25 < 0.6) but is correctly implemented as `Math.max`.

## Findings carried by this stage

BEN-03, BEN-06
