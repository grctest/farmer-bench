# 05 — Certification and program cycles

**Docs:** `lat.md/compliance-trade.md#Certification lifecycle and filing audits`, `lat.md/information-programs.md#FSA timing`. **Source:** `engine/certifications.ts#certificationDaysRemaining`, `:64` (local ordinal helper), `:143` (`transition_years * 365`), `engine/programs.ts` (FSA timing), `engine/finance/lending-night.ts:105` (`settlementSweepsNight`). Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Certification days remaining across years | `certificationDaysRemaining` derives from absolute ordinal | guarded |
| Audits / suspension windows | `certifications.ts:79,113,159` compute from `suspendedUntilYearIndex/Day` | guarded |
| FSA enrolment / payment days | `programs.ts` + Night sweep carry across years | guarded |
| Retention windows | `validity/retention.ts` persists | guarded |

## Caveat

`certifications.ts:64` uses a local `clock.yearIndex * 365 + clock.day` ordinal and `:143` hard-codes `365` instead of importing `DAYS_PER_CROP_YEAR` (`core/calendar.ts:12`). Consistent today; see F-2.

## Verdict

**HELD with caveat.** No functional reset found.
