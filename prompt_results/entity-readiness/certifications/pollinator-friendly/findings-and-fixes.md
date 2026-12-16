# Findings and fixes - pollinator friendly

## PF-N1 - RESOLVED (do not re-report)

- Evidence: `certificationPracticeReady` requires a low-drift spray ticket or recorded habitat work via `certificationLowDriftTicketRecorded`/`certificationHabitatWorkRecorded`, with `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15` (source-verified).

## PF-N4 - Enrolment payload omits the record obligation (Low, open)

- Evidence: the enrolment result does not state the annual record requirement or the practice predicate the agent must satisfy (prompt note; source shape).
- Fix: `src/farmbench/tools/registry/certification.ts` - include `recordObligation: { requiredRecords, practicePredicates, enablingTool }` in the enrolment result.
- Regression: positive - an enrolment lists the two practice routes; negative - other certifications are unchanged.

## PF-N2 - Corroboration is day-scoped, not season-scoped (Low)

- Evidence: record corroboration checks the work on the record's day (source-verified).
- Fix: `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` - accept work completed anywhere in the current crop year.
- Regression: positive - a spray completed earlier in the season satisfies the record; negative - a record with no work at all is still rejected.

## CER-02 - Premium proration not published in every sale result (Medium, open)

- Fix: return `appliedPremiumCents`, `prorationBasis` and certification id in every sale result.
- Regression: positive - reported premium equals cash delta; negative - no certification means zero.

## CER-07 - Certified applications never expire or renew (Medium, open)

- Fix: write `expiresAt` at certification; add renewal.

## CER-16 - No fixed-seed premium proof (High for evidence)

- Fix: unit test enrolling pollinator-friendly, recording a low-drift ticket and habitat work, selling an eligible crop, and asserting the 6% premium; a non-eligible outlet pays none.
