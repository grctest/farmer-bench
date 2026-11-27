# 05 — Certification and FSA program cycles

**Result: HELD with caveat. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/compliance-trade.md#Certifications`, `lat.md/information-programs.md#Programs`: certification transition years, audits, FSA enrolment/payment days, retention windows.

## Observed implementation

- `src/farmbench/engine/certifications.ts:133-145` — `certificationDaysRemaining(application, definition, clock)` returns 0 once certified, otherwise `max(0, certificationOrdinal(startedAt) + definition.transition_years * 365 - certificationOrdinal(clock))`.
- `src/farmbench/engine/programs.ts:118-120` — `FSA_ENROLMENT_DEADLINE_DAY = 30`, acreage report day 137; program timing helpers persist in `programsState`.
- `src/farmbench/engine/compliance.ts:407-435` — `auditComplianceFilings` runs once per year via an `audited:<year>` marker.

## Caveat (F-2)

`certifications.ts:143` hard-codes `365` rather than importing `DAYS_PER_CROP_YEAR` from `core/calendar.ts`. The values match today, but a horizon change would desynchronise certification transitions from the clock. Low-severity source-level drift; no runtime probe.
