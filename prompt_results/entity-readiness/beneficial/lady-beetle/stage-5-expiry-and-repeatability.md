# Stage 5 - Expiry and repeatability

Verdict: **Fully functional** (source-verified; LB-04 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Window | 30-day persistence | `untilDay: Math.min(365, clock.day + profile.persistenceDays)` | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (187) |
| Active predicate | Deterministic expiry | Active only when `releasedYearIndex === clock.yearIndex && day >= releasedDay && day <= untilDay` | `beneficials.ts#isActiveBeneficialRelease` (78-87) |
| Strongest release | Not stacked multiplicatively | `strongest = Math.max(strongest, profile.efficacy)` then one factor | `beneficials.ts#beneficialSuppression` (368-382) |
| Floor | Floored, not capped | `Math.max(MIN_SUPPRESSION, round((1 - strongest) * 1000) / 1000)` with `MIN_SUPPRESSION = 0.4` | `beneficials.ts` (66, 380-382) |
| Cap | Expired releases do not consume the cap | `active` filter feeds the six-release check | `beneficials.ts` (152-158) |
| Persistence | List survives a tick and year boundary | State array is untouched by the tick; the year index in the predicate winter-kills it; invariant accepts `untilDay <= 365` | `src/farmbench/engine/state/invariants-extra.ts` (470-495) |
| Spray interaction | Broad-spectrum insecticide removes releases | Surviving releases filter in the spray completion path | `src/farmbench/engine/crop-operations.ts` (1102-1119) |
| Repeatability | A second season is not locked out | Cap counts active only; id uniqueness is global via `uniqueBeneficialReleaseId` | `beneficials.ts` (152-158); `src/farmbench/core/ids.ts` (259-263) |

## Trace

The release is stored on `FieldState.beneficials` and read through the same predicate by the cap, the observation view, the scouting read, settlement and the invariant. No scheduler mutates the record; expiry is a pure function of the clock, so it is deterministic across ticks and survives the year boundary as an inert record. A new release rewrites the field's list as `[...active, release]` (`beneficials.ts` 204), which prunes inactive history at that moment; this is consistent with the winter-kill model and not required to retain history.

## Findings

### LB-04 - Inclusive window yields 31 active days and a year-boundary clamp (Low)

- Severity: Low (documentation/arithmetic drift). Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts` (78-87, 187).
- Why: a release on day 100 has `untilDay = 130` and is active while `day <= 130`, i.e. days 100..130 inclusive = 31 days for a 30-day persistence. A release after day 335 is clamped to day 365 and expires early. Both are deterministic and the clamp matches the winter-kill intent, but the actual window differs from the published 30 days.
- Fix: either `untilDay = day + persistence - 1` for an exact N-day window, or document the inclusive boundary; state the year clamp in the tool result.
- Positive regression: release on day 100 -> active on day 130, inactive on day 131 (or exactly 30 active days if the off-by-one is fixed).
- Negative regression: release on day 350 -> expires at the year boundary, never active in the next year.

## Regression scenarios

- Positive: release, advance one tick -> record persists and suppression unchanged within the window.
- Negative: advance past `untilDay` -> `activeBeneficialReleaseView` omits it, cap frees a slot, settlement factor returns 1.
