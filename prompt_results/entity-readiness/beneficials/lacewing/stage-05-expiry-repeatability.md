# Stage 5 — Expiry and repeatability

**Verdict: Functional (source-verified); the year-boundary window clamp is a
Low issue (LW-05). Runtime not re-probed.**

## Audited entity and scenario

`lacewing` (35-day persistence) released on day 120 of year 0; seed
`lacewing-audit-2026`, ruleset `realism_v1`, opening `standard`, horizon 365
days.

## Trace

| Check | Source | Result |
|---|---|---|
| Active window | `src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease` (line 75) | `releasedYearIndex === clock.yearIndex && clock.day >= releasedDay && clock.day <= untilDay` |
| Release dates | `beneficials.ts#releaseBeneficials` (line 183) | `releasedDay = clock.day`, `untilDay = Math.min(365, clock.day + 35 − 1)` |
| Days remaining | `beneficials.ts#activeBeneficialReleaseView` (line 358) | `daysRemaining = untilDay − clock.day + 1`; on release day = 35 |
| Deterministic expiry | `isActiveBeneficialRelease` | the real day after `untilDay` (or after the year rolls) is inactive; no randomness |
| Strongest active release | `beneficials.ts#beneficialSuppression` (line 489) | takes `Math.max` of active releases' efficacy per targeted pest; a weaker second release cannot increase suppression |
| Floored suppression | `beneficials.ts:511` | `Math.max(MIN_SUPPRESSION, Math.round((1 − strongest) * 1000) / 1000)`; for lacewing `1 − 0.3 = 0.7`, floor `0.4` is not binding |
| Cap counts active only | `beneficials.ts#releaseBeneficials` (line 145) | expired/prior-year records do not consume the six-release cap |
| Tick durability | `src/farmbench/engine/tick.ts#runTick` | no code path rewrites `field.beneficials`; the lazy window predicate governs liveness |
| Year boundary | `isActiveBeneficialRelease` | requires `releasedYearIndex === clock.yearIndex`, so a prior-year record goes inactive even if `untilDay` was `365` |
| Spray expiry | `src/farmbench/engine/crop-operations.ts` (`applySprayWorkOrderCore`, line 1166) | a broad-spectrum insecticide removes active releases for the current year; this is the documented "expire on spray" behaviour |
| Truncation disclosure | `beneficials.ts#isBeneficialWindowTruncated` (line 253) + `activeBeneficialReleaseView` | `windowTruncated` is published in the view, but not on the release result |
| Compaction on new release | `beneficials.ts#releaseBeneficials` (line 201) | `beneficials: [...active, release]` drops expired records from the array (LW-10) |

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| 35-day window is exact and deterministic | `source-verified` | `beneficials.ts:75`, `:183`; committed test `tests/unit/engine/beneficial-window.test.ts` (`committed-artifact`) |
| Strongest active release controls suppression | `source-verified` | `beneficials.ts:489-509` |
| Suppression is floored at `MIN_SUPPRESSION` | `source-verified` | `beneficials.ts:511`; `MIN_SUPPRESSION` at line 63 |
| Effective cap counts active records only | `source-verified` | `beneficials.ts:145`; `invariants-extra.ts:537-549` |
| Year boundary deactivates prior-year releases | `source-verified` | `beneficials.ts:75` |
| Release records persist across ticks | `source-verified` | `tick.ts` does not rewrite `field.beneficials`; `activeBeneficialReleaseView` filter |
| Broad-spectrum spray removes active releases | `source-verified` | `crop-operations.ts:1166` |
| `untilDay` clamps at 365 and the full band is charged | `source-verified` | `beneficials.ts:183`; `beneficials.ts:168` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials`; expiry visible in `scout_field`/observation and `beneficialExpiryAlerts` |
| Exact schema | stage-2 schema |
| Registration / availability | stage 2 |
| Handler | `beneficials.ts#isActiveBeneficialRelease`, `#releaseBeneficials`, `#beneficialSuppression` |
| Engine mutation | none for expiry (lazy predicate); new release appends/prunes the array |
| Scheduler / Night caller | agronomy Night settlement reads the same predicate |
| Persisted state / invariants | `FieldState.beneficials`; `invariants-extra.ts:537-565` |
| Observation / alert | `activeBeneficialReleaseView.daysRemaining`, `.windowTruncated`; `beneficialExpiryAlerts` |
| Ledger / NAV settlement | expiry stops quality suppression; no cash reversal |
| Evidence class | `source-verified` (runtime not re-probed) |

## Repeatability notes

- A second season is reachable: the cap counts only active records, so a
  prior-year release does not block a new one.
- A new release on a later day inside an active window is allowed and fully
  charged; because `beneficialSuppression` takes the strongest efficacy it
  extends coverage but adds no suppression (LW-07).
- A release on day 332–365 is clamped at day 365 (`Math.min(365, …)`), so the
  effective window is shorter than 35 days while the full per-acre band is
  charged; the handler does not report the truncation (LW-05).
