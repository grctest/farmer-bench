# Stage 3 - Record and practice duties

Verdict: **Partially functional**. Records are required and survive audit, but the field-history corroboration path is dead.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `log_certification_record` is registered once, phase M/A/E | source-verified | `src/farmbench/tools/registry/certification.ts:254-280` |
| Bare counters are refused; evidence must be dated and corroborated | source-verified | `certification.ts:298-344`; engine `src/farmbench/engine/certifications.ts:473-515` |
| Herd evidence corroborates against a dated husbandry procedure | source-verified | `certifications.ts:485-497` |
| Field evidence corroborates against field history or a completed work order | source-verified, with a dead branch | `certifications.ts:498-514` |
| The field-history branch can never match | source-verified | `src/farmbench/engine/state/field-state.ts:438-442` has no `day`; `certifications.ts:503-506` compares `day === evidence.day` |
| Records are persisted on the application | source-verified | `recordCertificationPractice` (`certifications.ts:830-865`) |
| Completeness is year-aware and requires the annual count for each year since enrolment | source-verified | `certificationRecordsComplete` (`certifications.ts:533-564`) |
| Incomplete records withhold the premium and may suspend at audit | source-verified | `resolveCertificationSale` (`:1073-1123`); Night `:711-763` |
| Missing-record consequence is specific and actionable | source-verified | notice `CERTIFICATION_PREMIUM_WITHHELD` with enabling tool `log_certification_record` (`:1108-1123`; `certification.ts:479-488`) |

## Complete trace

- **Public tool/action and schema**: `log_certification_record` - `certification.ts:256-280`.
- **Registration/availability**: `registry.ts:173`; no state predicate.
- **Handler**: `certification.ts:281-385`.
- **Engine mutation**: `recordCertificationPractice`.
- **Scheduler/Night caller**: `auditCertificationsNight` reads completeness each Night (`certifications.ts:687-788`, wired at `lending-night.ts:137`).
- **Persisted state and invariants**: `records` bounded at 2000 with dated field/herd references (`invariants-extra.ts:913-936`).
- **Observation/alert**: `recordsComplete` and `enablingTool` in `observe-views.ts:1198-1216`; `get_certifications` reports counts and completeness (`certification.ts:455-465`).
- **Ledger/NAV settlement**: indirect through the premium gate.

## Findings

- **LC-02 (Medium)**: the field-history branch is dead. Fix: persist the completion day on `FieldHistoryEntry` at harvest or remove the branch and correct the doc comment (`certifications.ts:466-472`).
  - Positive regression: a record dated to a harvest day is accepted.
  - Negative regression: a future-dated record is still rejected (`certifications.ts:478-484`).
