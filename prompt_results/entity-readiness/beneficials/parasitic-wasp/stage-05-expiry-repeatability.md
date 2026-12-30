# Stage 5 — Expiry and repeatability

**Verdict: Functional (source-verified). The year-boundary clamp and the
non-stacking repeat are Low findings.**

## Deterministic 25-day window

- Window written as `untilDay = Math.min(365, clock.day + 24)` for
  `persistenceDays = 25` (`beneficials.ts:180-184`).
- Active predicate: `releasedYearIndex === clock.yearIndex && day >=
  releasedDay && day <= untilDay` (`isActiveBeneficialRelease`,
  `beneficials.ts:75-85`). Day 365 is the last possible active day; the
  record becomes inactive at the next day or year.
- The active predicate is shared by `beneficialCapSummary`,
  `strongestBeneficialRelease`, `beneficialFieldEligibility`,
  `activeBeneficialReleaseView`, `beneficialFieldFactor` and the settlement
  path, so the view and the settlement cannot disagree.

| Check | Evidence | Class |
|---|---|---|
| 25-day window | `BENEFICIAL_PROFILES.parasitic_wasp.persistenceDays = 25`; `untilDay` formula `beneficials.ts:180` | `source-verified` |
| Strongest active release drives suppression | `beneficialSuppression` takes `Math.max` of `profile.efficacy` over active targeting releases (`beneficials.ts:489-505`); `strongestBeneficialRelease` (`:286`) uses the same rule | `source-verified` |
| Floored, not capped, by `MIN_SUPPRESSION` | `Math.max(MIN_SUPPRESSION, round((1 - efficacy) * 1000) / 1000)`; `MIN_SUPPRESSION = 0.4`; 0.4 efficacy → 0.6 | `source-verified` |
| No accumulation | two active releases never add: only the strongest efficacy is used | `source-verified` |
| Release list persists across a tick | `field.beneficials` is part of `FieldState` (`state/field-state.ts:223`), serialized with state; the tick never prunes it | `source-verified` |
| Release list survives a year boundary | the record remains in `field.beneficials`; the year check in `isActiveBeneficialRelease` makes it inactive and the cap counts only active records (`invariants-extra.ts:539-547`) | `source-verified` |
| Second-season release works | expired releases are dropped from `[...active, release]` at the next successful release (`beneficials.ts:200`) and never consume the cap; covered by the committed test "retired releases stop consuming the six-release cap" (`tests/unit/biofixes-beneficials.test.ts:88`) | `source-verified` / `committed-artifact` |
| Window truncation visible | `isBeneficialWindowTruncated` (`beneficials.ts:252`) is surfaced in `activeBeneficialReleaseView.windowTruncated` (`:391`); the release handler result does not include it | `source-verified` |

## Repeatability checks

- Active cap is six; a seventh active release returns `RECORD_CAP_EXCEEDED`
  before charging (`beneficials.ts:150-154`).
- Same beneficial on the same day is refused with
  `PRECONDITION_FAILED`/`DUPLICATE_RELEASE` by the handler
  (`field-work.ts:1897-1910`).
- A later-day release of the same beneficial inside the window is accepted and
  fully charged, but adds no suppression (PW-06); it only extends the window.
- The `releaseBeneficials` doc comment still says releases "expire on spray";
  there is no spray-expiry caller in `src/` (PW-08).

## Year-boundary caveat (PW-05)

A release on day 350 has `untilDay = 365`, only 16 active days, but the handler
charges the full per-acre band and returns no truncation field. The
observation view's `windowTruncated:true` will show it later.
