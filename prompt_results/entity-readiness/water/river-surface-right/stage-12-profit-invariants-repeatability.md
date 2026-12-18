# Stage 12 — Profit, invariants and repeatability

Verdict: **Partially functional** — guard paths and persistence are source-verified; a fixed-seed 365-day profit reconciliation is **Not verifiable** without a runtime probe (operator forbade tests/LLM). **source-verified** for static claims.

## Persona

Seed `7`, ruleset `standard`, base pivot farm, 365-day horizon; second season used only for source-derived persistence reasoning. **No dispatcher probe was run.**

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| right expiry persists and blocks irrigation/NAV | `water-rights.ts:279-284`; `scoring.ts:390-402` | source-verified | pass |
| drought state derived from persisted events | `water-rights.ts#droughtSeverityForState:393-402` | source-verified | pass |
| burst history persists via absolute `burstUntilDay` | `water-rights.ts#absoluteDay:1047-1049,1137-1145` | source-verified | pass |
| yearly use resets once per crop year | `water-rights.ts#normalizeWater:196-213` | source-verified | pass |
| re-buy preserves use within a year | `water-rights.ts:330` | source-verified | pass |
| guard paths fail safely (no right, limit, well capacity, saturated, burst) | stage 3 evidence matrix | source-verified | pass |
| invariants across tick/year | `tick.ts#runTick`; `state/invariants*.ts` | source-verified | pass |
| 365-day profitability of the surface right | — | runtime-probed | **Not verifiable** |
| second-season economics | — | runtime-probed | **Not verifiable** |

## Complete trace

- **Exposed.** All acquisition/irrigation/hazard tools are provider-visible in their phases; no hidden enabling tool is required beyond those named in rejection data.
- **Reachable.** Open-source-only reasoning: the agent can buy the right (282,000¢), test the well (25,000¢), winterise (6,000¢), repair a burst (65,000¢), arm frost protection (18,000¢) and service a pivot (6,000¢). Each has a registered handler and a cash guard.
- **Executed.** Source-level execution path is complete (stages 2–11). Runtime execution was not probed, so no claim is made that a seeded dispatcher run reaches terminal state without harness faults.
- **Effective.** Persisted truth: `state.water.rights/wells/irrigationEvents`, `field.soil.waterMm`, `field.burstUntilDay`/`burstCostPosted`, `frostGuardOrdinal`, `winterisedYearIndex`. All settlement reads use these, not caller labels.
- **Observable and recoverable.** Denials name enabling tools; expiry, burst, winterisation and drought are all published through status reads and observations.
- **Settled and durable.** Year boundary: `normalizeWater` zeroes `usedMl` when `lastIrrigationYearIndex !== yearIndex`; `expiresYearIndex < yearIndex` blocks both irrigation and NAV credit; absolute burst day survives rollover. `assertStateInvariants` runs each Night close and the cheap summary tier every tick.
- **Repeatable and economical — technical.** Second cycle repeats because the right, well and expiry persist; guard paths are non-destructive; drought is re-derived each day from events. **Economics:** source arithmetic gives 80 ML design supply at 315 LPM (cutoff 0.475) purchased for 282,000¢ with ~1,218¢/yr settled energy and no resale; whether the extra 55 ML over the implicit 25 ML well pays for the purchase depends on yield response that this audit cannot quantify without a run. Reported separately as RS-04; entity profitability is **not verifiable** from source alone.

## Exact source symbols

`engine/water-rights.ts#normalizeWater/#ensureFieldWater/#acquireWaterRight/#droughtSeverityForState/#absoluteDay/#burstActive/#frostGuardActiveOn` · `engine/scoring.ts#waterRightCapitalCents` · `engine/tick.ts#runTick` · `engine/state/invariants.ts#assertStateInvariants`.

## Gaps

RS-02 (implicit well bypass), RS-03 (observed capacity basis), RS-04 (economic payback). Runtime success is explicitly not claimed.
