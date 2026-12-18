# Stage 5 - Expiry and repeatability

Scope: does the 35-day window expire deterministically, is suppression strongest-active and floored, and does the release list persist across a tick and year boundary?

Scenario: `beneficial-02-lacewing`, ruleset `realism_v1`, F-001 40 acres soybean, release day 140, horizon 365 (year 0). Not run.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `isActiveBeneficialRelease`, `beneficialSuppression`, `MAX_BENEFICIAL_RELEASES_PER_FIELD`, `MIN_SUPPRESSION` | source-verified | Pass |
| Reachable | cap counts only active records; expired records do not block | source-verified | Pass |
| Executed | `untilDay = min(365, releasedDay + persistenceDays - 1)`; active iff same `yearIndex` and `releasedDay <= day <= untilDay` | source-verified | Pass with BEN-W2 |
| Effective | strongest active release drives the pest-specific factor; floor `max(0.4, 1 - efficacy)` | source-verified | Pass |
| Observable | `activeBeneficialReleaseView` filters by the same predicate; expiry alert at <= 3 days | source-verified | Pass |
| Durable | records live in `FieldState.beneficials`; no tick or rollover code deletes them; the next successful release prunes inactive records on that field | source-verified | Pass |
| Repeatable | second-season release is allowed (active count 0) and ids keep increasing across retained records | source-verified | Pass (logic) |

## Trace

| Field | Reading |
|---|---|
| Tool / schema | `release_beneficials`; `scout_field`; `get_observation` alerts |
| Registration / availability | M/A/E; no state predicate |
| Handler | duplicate same-day guard; engine cap check |
| Engine mutation | `releaseBeneficials` sets `untilDay` and replaces the field list with `[...active, release]` (inactive records on that field are dropped at that moment) |
| Scheduler / Night caller | `createAgronomySystem` reads the window every tick; year rollover advances `clock.yearIndex` in `advancePhase` |
| Persisted state / invariants | `BeneficialRelease` fields; `assertCropAnimalCareState` enforces active cap and `untilDay <= 365` |
| Observation | `activeBeneficialReleaseView` (`daysRemaining = untilDay - day + 1`), `beneficialExpiryAlerts` |
| Ledger / NAV settlement | none at expiry (no refund, no write-off of the record) |
| Exact source symbols | `isActiveBeneficialRelease`, `beneficialReleasedToday`, `beneficialSuppression`, `beneficialFieldFactor`, `activeBeneficialReleaseView`, `beneficialExpiryAlerts`, `advancePhase` |
| Evidence class | source-verified; no runtime probe |

## Window arithmetic

- Inclusive window: released day 140 -> `untilDay = 140 + 35 - 1 = 174`, i.e. 35 active days (140..174).
- Year boundary: a release on day 350 -> `untilDay = min(365, 384) = 365`, i.e. 16 active days, but the full 2,200¢/acre is charged. On day 365 the release is active for one day. `isActiveBeneficialRelease` also requires `releasedYearIndex === clock.yearIndex`, so the record is winter-killed at rollover regardless of the clamp.
- Cap: `active.length >= 6` refuses the seventh; expired and prior-year records are ignored, so a six-release season does not lock the next one.
- Suppression: `beneficialSuppression` takes the maximum efficacy among active releases targeting the pest, then `max(0.4, round((1 - efficacy) * 1000) / 1000)`. Lacewing -> 0.7.
- Floor reachability: the strongest published efficacy is 0.4 (`parasitic_wasp`), so the smallest reachable factor is 0.6. `MIN_SUPPRESSION = 0.4` is never binding today (BEN-W15).

## Findings

- **BEN-W2 (Low)** - the paid window is truncated near the year boundary without proration or an explicit refusal, and the release result does not warn; the truncation is only visible later in the view's `daysRemaining`.
- **BEN-W8 (Low)** - a release is not bound to the stand that justified it. `terminate_crop`, harvest and replant do not clear it; within its window it can suppress pests of a later, different crop on the same field, and the view keeps publishing the old targets.
- **BEN-W13 (Low)** - a broad-spectrum insecticide deletes active releases in `applySprayWorkOrderCore` (`survivingBeneficials`) with no notice or alert, so the agent only discovers the loss by re-scouting.

## Verdict

Expiry and repeatability: **Partial.** Expiry is deterministic and active-only capping makes a second season work. The year-boundary truncation, stand-unbound lifetime and silent spray kill are Low defects. No release lifecycle was exercised at runtime.
