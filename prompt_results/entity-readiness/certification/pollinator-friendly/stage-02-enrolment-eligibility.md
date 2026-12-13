# Stage 2 - Enrolment and eligibility

Verdict: **Partially functional**: the gate is state-shaped but its evidence is caller-attestable.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `apply_certification` is the single enrolment entry, phase M/A/E | source-verified | `src/farmbench/tools/registry/certification.ts:77-101` |
| Duplicate (non-expired) enrolment is refused | source-verified | `certification.ts:120-134` |
| Pollinator enrolment requires a field stand or history of a covered crop | source-verified | `src/farmbench/engine/certifications.ts:430-445` |
| It also requires a low-drift spray ticket **or** recorded habitat work | source-verified | `certifications.ts:446-455` |
| The low-drift predicate reads a completed spray work order with `bufferM >= 15`, a `stopRule` and `readBack.confirmed === true` | source-verified | `certifications.ts:314-340` (`POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15`) |
| Those ticket fields are caller-supplied at spray booking | source-verified | `src/farmbench/tools/registry-work-orders.ts:1916-1935`, `:2125-2130`; parsing `src/farmbench/engine/spray-ticket-terms.ts:528-589`; `readBack` accepts a boolean (`:480-499`) |
| The habitat predicate accepts an ecosystem market record with "habitat" practice, or an operations-log entry whose free-text `action` contains "habitat" | source-verified | `certifications.ts:342-376` |
| `file_log_entry` accepts any 1..64-char action text from the caller | source-verified | `src/farmbench/tools/registry/records.ts:22-60`; `src/farmbench/engine/operations-log.ts:200-250` |
| The ecosystem path is real but narrower: it needs logged `plant` and `terminate` actions on the field | source-verified | `src/farmbench/catalog/ecosystem-markets.ts:20-26` (`habitat_strip: ['plant','terminate']`); `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:1920-1970`); `ecosystemFieldPracticeEligible` (`src/farmbench/engine/ecosystem-markets.ts:242-275`) |
| Fee is charged once and a refused enrolment posts nothing | source-verified | `certification.ts:186-228` |
| Rejection is specific and non-destructive | source-verified | `certification.ts:178-185` (`FIELD_PRACTICE_INELIGIBLE` with the reason string) |

## Complete trace

- **Public tool/action and schema**: `apply_certification` - `certification.ts:81-100`.
- **Registration/availability**: `registry.ts:173`; no state predicate.
- **Dispatch**: `validateToolArgs`; `normalizeToolArgKeys`.
- **Handler**: `certification.ts:101-250`.
- **Engine mutation**: `certificationPracticeReady` (`certifications.ts:387-464`), `createCertificationApplication` (`:791-827`), `postLedgerEntry`.
- **Scheduler/Night caller**: application read by `auditCertificationsNight` (`certifications.ts:687`) from `src/farmbench/engine/finance/lending-night.ts:137`.
- **Persisted state and invariants**: `CertificationApplicationState` (`src/farmbench/engine/state/compliance-state.ts:19-36`); `assertCertifications`.
- **Observation/alert**: enrolment payload (`certification.ts:230-248`); compliance rows (`src/farmbench/engine/compliance.ts:973-991`).
- **Ledger/NAV settlement**: fee debit `marketing` / credit `cash`.

## Findings

- **PF-01 (Medium)**: the practice gate trusts caller-authored evidence. Fix: for the low-drift arm, derive drift conditions from the completed pass (`sprayDriftDecision`, persisted weather at completion) instead of declared ticket fields, or require the ticket's `readBack` to be operator-derived; for the habitat arm, require an ecosystem enrollment or a completed habitat work order rather than a free-text log entry. Positive regression: a spray with a declared 15 m buffer but a state-derived high-drift day does not unlock enrolment. Negative regression: a real low-drift completed pass still unlocks it.
