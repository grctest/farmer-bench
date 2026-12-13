# Stage 6 - Observation and alerts

Verdict: **Partially functional**: the core status readout is present; expected records, expiry and suspension deadline are incomplete.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| Sales slice publishes certifications with status, counts, completeness, crops, premium and enabling tool | source-verified | `src/farmbench/engine/observe-views.ts:855`, `:1187-1216`, `:5153` |
| Status is clock-derived | source-verified | `certificationStatusFromState` (`src/farmbench/engine/certifications.ts:115-141`) |
| `expectedRecords` uses the bare annual requirement | source-verified | `observe-views.ts:1196-1197` versus `certificationExpectedRecords` (`certifications.ts:280-295`) |
| `get_certifications` publishes status, days remaining, audit history, skip flag, next seeded audit day | source-verified | `src/farmbench/tools/registry/certification.ts:436-489` |
| Compliance readout lists the certification with due day and enabling tool | source-verified | `src/farmbench/engine/compliance.ts:973-991` |
| Reinstatement deadline alert is live | source-verified | `src/farmbench/engine/observe-alerts.ts:686-703` |
| Expiry alert cannot fire (`expiresAt` never written) | source-verified | `observe-alerts.ts:683-694`; no enrolment writer |
| Quotes expose the outlet certification requirement | source-verified | `src/farmbench/tools/registry/quotes.ts:332-334` |

## Complete trace

- **Public tool/action**: observation on every envelope; `get_certifications` (`phase: '*'`).
- **Registration/availability**: `registry.ts:173`; always available.
- **Handler -> engine mutation**: none (read).
- **Scheduler/Night caller**: alerts derive from persisted state.
- **Persisted state and invariants**: reads `CertificationApplicationState`.
- **Observation/alert**: `salesView.credentials.certifications`, deadlines, compliance rows.
- **Ledger/NAV settlement**: none.

## Findings

- **LC-04 (Low)**: `expectedRecords` under-reports in later years. Fix: use `certificationExpectedRecords`.
  - Positive regression: year 2 shows 2.
  - Negative regression: year 1 shows 1.
- **LC-05 (Low)**: unreachable expiry. Fix: write `expiresAt` from a published term or delete the branch.
  - Positive regression: past-term application reports `expired` and can re-enrol.
  - Negative regression: in-term application stays `certified` and duplicate enrolment is refused.
