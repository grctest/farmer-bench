# Stage 3 - Record and practice duties

Verdict: **Partially functional**. Records are required and survive audit, but habitat/spray evidence is crop-stand-bound and one corroboration path is dead.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `log_certification_record` is registered once, phase M/A/E | source-verified | `src/farmbench/tools/registry/certification.ts:254-280` |
| Bare counters are refused; evidence must be dated and corroborated | source-verified | `certification.ts:298-344`; `src/farmbench/engine/certifications.ts:473-515` |
| The field-history corroboration branch can never match | source-verified | `src/farmbench/engine/state/field-state.ts:438-442` has no `day`; compared at `certifications.ts:503-506` |
| Work-order and herd-procedure evidence can match | source-verified | `certifications.ts:485-513` |
| Records persist and the annual duty repeats per year | source-verified | `recordCertificationPractice` (`:830-865`); `certificationRecordsComplete` (`:533-564`) |
| Incomplete records withhold the premium and feed the audit | source-verified | `resolveCertificationSale` (`:1073-1123`); Night `:711-763` |
| Habitat/spray evidence is read from the field's **current** crop stand | source-verified | `certifications.ts:334-339` (`field?.cropStand?.cropId`), `:356-360`, `:370-374` |
| Harvest clears `cropStand` | source-verified | `src/farmbench/engine/crop-completion-harvest.ts:388` removes the stand at the final cut (`const { cropStand: _removed, ...cleared }`), mirrored at `crop-completion.ts:1558` |
| Field history keeps the crop after harvest | source-verified | `withFieldHistory` writes a row at harvest (`crop-completion-harvest.ts:161`); `FieldHistoryEntry` (`field-state.ts:438-442`) |

## Complete trace

- **Public tool/action and schema**: `log_certification_record` - `certification.ts:256-280`.
- **Registration/availability**: `registry.ts:173`; no state predicate.
- **Handler**: `certification.ts:281-385`.
- **Engine mutation**: `recordCertificationPractice`.
- **Scheduler/Night caller**: `auditCertificationsNight` each Night (`certifications.ts:687-788`, `lending-night.ts:137`).
- **Persisted state and invariants**: `records` (bounded, `invariants-extra.ts:913-936`).
- **Observation/alert**: `observe-views.ts:1198-1216`; `certification.ts:455-465`.
- **Ledger/NAV settlement**: indirect through the premium.

## Findings

- **PF-02 (Medium)**: after harvest the field stand is gone, so a completed spray or habitat action on that field no longer counts toward enrolment (or a later re-enrolment), even though `fieldHistory` records the crop. Fix: consult `fieldHistory` and zone histories in `certificationLowDriftTicketRecorded`/`certificationHabitatWorkRecorded` (as `certificationPracticeReady` already does for the habitat presence check at `:431-438`). Positive regression: a completed low-drift spray on a field harvested last month still unlocks enrolment. Negative regression: a spray on a field that never grew a covered crop still does not.
- **PF-04 (Medium)**: dead field-history corroboration branch (shared). Fix: persist the completion day on the history row or remove the branch and update the doc comment.
  - Positive regression: a record dated to a harvest day is accepted.
  - Negative regression: a future-dated record is rejected.
