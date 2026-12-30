# 05 Neutrality

## Scope

Verify fields without releases, expired releases, winter/year rollover, and absent greenhouse seams remain neutral and replay-stable.

## Stage verdict

**Partially functional (source-verified)** — the active-release predicate makes expired and prior-year field releases neutral, and an absent greenhouse seam is neutral. Two defects: at factor 1 the arithmetic wrapper is not a floating-point identity (BI-07), and greenhouse release records use absolute ordinals so they are not winter-killed at the year rollover (BI-05).

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `activeBeneficialReleaseView`, `beneficialCapSummary` and `beneficialFieldEligibility` use the shared active predicate. |
| Reachable | Pass | Read-only reads. |
| Executed | Pass | All neutrality claims are structural; no runtime probe. |
| Effective | Partial | Expired and prior-year releases are excluded from settlement; the `withBeneficials` wrapper is applied even at factor 1 (BI-07). |
| Observable and recoverable | Pass | Expired releases disappear from the active view and expiry alerts stop firing. |
| Settled and durable | Partial | Greenhouse records persist across the year boundary and keep counting (BI-05). |
| Repeatable and economical | Pass | Replay is deterministic (no RNG in the release path). |

## Evidence matrix

| Scenario | Path | Neutral behaviour in current source | Source symbol | Evidence class |
|---|---|---|---|---|
| No releases on a field | `fieldPestSuppression` → `cropRelevantBeneficialSuppression` | `beneficialSuppression` returns exactly `1`; `withBeneficials` still computes `1 - (1 - q) * 1`, which can differ from `q` by one ULP (BI-07). | `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression`, `src/farmbench/engine/agronomy.ts#fieldPestQuality` | source-verified |
| Release past `untilDay` | `isActiveBeneficialRelease` | `clock.day <= release.untilDay` fails; not counted in cap, not in view, not in suppression, not in alerts. | `src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease` | source-verified |
| Prior crop year | `isActiveBeneficialRelease` | `release.releasedYearIndex === clock.yearIndex` fails; prior-year field releases are winter-killed and can be pruned by the next release. | `src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease`, `src/farmbench/engine/beneficials.ts#releaseBeneficials` | source-verified |
| Year rollover, greenhouse | `activeGreenhouseBeneficialReleases` | Compares absolute `yearIndex * 365 + day` against `releasedOrdinal`/`expiresOrdinal`; a release made in December remains active into January — unlike the field record (BI-05). | `src/farmbench/engine/greenhouse-climate.ts#activeGreenhouseBeneficialReleases` | source-verified |
| Absent greenhouse seam | `fieldPestQuality`, `greenhouseFor` | When `field.greenhouseClimate === undefined`, `diseaseFactor` is exactly `1` in agronomy; `manage_greenhouse` actions return NOT_FOUND/ENABLING_TOOL_REQUIRED; observation omits the greenhouse block. | `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `src/farmbench/engine/greenhouse-climate.ts#greenhouseFor` | source-verified |
| Absent greenhouse seam on climate enable | `enableGreenhouseClimate` | Requires `field.protectedStructure`, otherwise `PREREQUISITE`; nothing changes on refusal. | `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate` | source-verified |
| Replay stability | `releaseBeneficials` etc. | No draw from any RNG stream; ids are deterministic; observation is deterministic. `uniform` is used only for greenhouse fault/weather tags, not release record content. | `src/farmbench/engine/beneficials.ts#releaseBeneficials` | source-verified |
| Greenhouse record expiry | `advanceGreenhouseNight` | Recomputes `beneficialReleases` from active dated records nightly; expired records drop out and the count is corrected (resolved in prior wave). | `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` | source-verified |

## Trace

1. **No release:** `beneficialSuppression` initialises `strongest = 0` and returns `1`; `cropRelevantBeneficialSuppression` returns `1`; `fieldPestQuality` still wraps the result in `withBeneficials`, which is an identity mathematically but not bit-exactly in IEEE-754 for many inputs (e.g. `1 - (1 - 0.1) !== 0.1`).
2. **Expired release:** `isActiveBeneficialRelease` requires same `yearIndex`, `clock.day >= releasedDay`, `clock.day <= untilDay`. Every consumer (`activeBeneficialReleaseView`, `beneficialCapSummary`, `beneficialFieldEligibility`, `cropRelevantBeneficialSuppression`, `beneficialExpiryAlerts`, the invariant cap check) uses this predicate.
3. **Year rollover:** the field release is keyed by `releasedYearIndex` and therefore inactive in the next year. `releaseBeneficials` rewrites `field.beneficials` to `[...active, new]`, pruning the inactive records.
4. **Greenhouse year rollover:** `activeGreenhouseBeneficialReleases` falls back to absolute ordinals (`yearIndex * 365 + day`) for `beneficialReleaseRecords`. A 28-day record created late in year 0 remains active in year 1 until its ordinal expires, and `advanceGreenhouseNight` keeps its count.
5. **Absent greenhouse seam:** `greenhouseClimate === undefined` leaves `diseaseFactor = 1` in `fieldPestQuality`; `greenhouseFor` returns `undefined`; `manage_greenhouse` actions return an error; observation has no `greenhouse` block.
6. **Replay:** the release path and all beneficial observation fields are deterministic and seeded exclusively from state.

## Findings linked

- BI-05 (Low): greenhouse releases survive year rollover.
- BI-07 (Low): floating-point identity.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: neutral for expired/absent paths with two low-severity deviations.

