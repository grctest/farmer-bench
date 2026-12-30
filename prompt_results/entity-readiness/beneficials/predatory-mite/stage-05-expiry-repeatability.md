# Stage 5 — Expiry and repeatability

**Stage verdict: Fully functional (source-verified; runtime not re-probed), with
two Low friction findings (P-05 window clamp not reported; P-09 history
compaction).**

## Audited entity and scenario

`predatory_mite` on soybean, seed `predatory-mite-audit-2026`, ruleset
`realism_v1`, opening `standard`, horizon 365 days.

## Expiry and repeatability trace

1. **Window write.** `beneficials.ts#releaseBeneficials` (line 183) sets
   `untilDay = Math.min(365, clock.day + profile.persistenceDays - 1)`.
   For `predatory_mite` (28 days) released on day 100 → `untilDay = 127`; active
   on days 100..127 inclusive (28 days), expired from day 128.
2. **Active predicate.** `beneficials.ts#isActiveBeneficialRelease` (line 75):
   `releasedYearIndex === clock.yearIndex && clock.day >= releasedDay &&
   clock.day <= untilDay`. Expiry is deterministic and clock-driven; there is
   no Night job, and a release is winter-killed at the year boundary because
   `releasedYearIndex` no longer matches.
3. **Strongest-release rule.** `beneficialSuppression` (line 489) takes the
   maximum `efficacy` among active releases whose target includes the pest and
   returns `Math.max(MIN_SUPPRESSION, round((1 - efficacy) * 1000) / 1000)`.
   Stacked releases do not add; they are floored at 0.4 and never capped below
   the best single efficacy.
4. **Repeatability.** The cap counts only active records
   (`isActiveBeneficialRelease` filter, lines 148-154), so an expired six-release
   season never blocks a later season. `beneficialFieldEligibility` exposes
   `RELEASED_TODAY` and `RECORD_CAP_EXCEEDED` reasons for a picker.
5. **Persistence across a tick / year boundary.** `field.beneficials` is part
   of canonical `FieldState`; no tick system rewrites it (`tick.ts` has no
   `beneficial` reference). `assertCropAnimalCareState` validates it on the
   full tick (`invariants-extra.ts:537-565`). At a year boundary the record is
   retained but inactive; the next release writes `beneficials: [...active,
   release]`, which drops the prior-year records (P-09).
6. **Window truncation.** A release on day 350 gets `untilDay = 365` (16 days
   active, not 28). `isBeneficialWindowTruncated` (line 253) and
   `activeBeneficialReleaseView` surface `windowTruncated: true`, but the
   `release_beneficials` success payload does not include `untilDay`,
   `windowTruncated` or `effectiveDays` (P-05).

## Acceptance checks

| Requirement | Source result |
|---|---|
| 28-day window expires deterministically | yes — `untilDay = day + 27`, inclusive, year-index gated |
| Strongest active release drives suppression | yes — max efficacy, per pest |
| Floor is `Math.max(MIN_SUPPRESSION, 1 - efficacy)` with 0.4 | yes — `MIN_SUPPRESSION` exported, applied at `beneficials.ts:509-511` |
| Release list survives a tick | yes — no tick writer |
| Release list across year boundary | retained but inactive (winter-killed); when a new release is added the old records are compacted away (P-09) |
| Second cycle / second season works | yes on source — active-cap predicate matches the year; no lingering cap |
| Guard paths fail safely | yes — a release past the cap or without a crop stand is refused before charge |

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| 28-day window formula | `source-verified` | `beneficials.ts:183` |
| Active predicate (year + day window) | `source-verified` | `beneficials.ts:75-84` |
| Strongest active release, floored suppression | `source-verified` | `beneficials.ts:489-512` |
| Cap counts active releases only | `source-verified` | `beneficials.ts:148-154`, `265-281` |
| Winter-kill at year boundary | `source-verified` | `isActiveBeneficialRelease` year comparison (80) |
| Tick has no beneficial writer | `source-verified` | `src/farmbench/engine/tick.ts` (no `beneficial`) |
| Invariants validate release cap/ids/window | `source-verified` | `invariants-extra.ts:537-565` |
| Window truncation flag | `source-verified` | `beneficials.ts:253-261`, `activeBeneficialReleaseView` (390) |
| Committed test pins inclusive window and expiry | `committed-artifact` | `tests/unit/engine/beneficial-window.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials`; reads via `scout_field` / `get_observation` |
| Exact schema | `fieldId`/`field_id`; `beneficialId`/`beneficial_id`; optional `lotId`/`lot_id` |
| Registration / availability | unique entry; phase `M/A/E` |
| Handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` |
| Engine mutation | `releaseBeneficials` (write); `isActiveBeneficialRelease` / `beneficialSuppression` (read/expire) |
| Scheduler / Night caller | none; expiry is a predicate on `state.clock` evaluated on reads and settlement |
| Persisted state / invariants | `FieldState.beneficials`; `assertCropAnimalCareState` |
| Observation / alert | `activeBeneficialReleaseView`, `beneficialCapSummary`, `beneficialExpiryAlerts` (<=3 days remaining) |
| Ledger / NAV settlement | none at expiry (no cash or NAV change) |
| Evidence class | `source-verified` |
