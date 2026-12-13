# Stage 6 - Observation and alerts

Verdict: **Partially functional**: status, crops and the next enabling tool are disclosed; due dates, suspension deadline and "payment day" are only partly exposed and one alert is unreachable.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `buildObservation` publishes a sales slice with certifications | source-verified | `src/farmbench/engine/observe-views.ts:855` (`buildSalesObservationSlices`), `:1187-1216`, `:4680` -> `salesView` at `:5153` |
| The slice discloses status, record count, expected records, `recordsComplete`, crop ids, fee, premium and `enablingTool` | source-verified | `observe-views.ts:1204-1215` |
| `expectedRecords` is the bare annual requirement, not the derived multi-year expectation | source-verified | `observe-views.ts:1196-1197` (`definition?.annual_record_requirement ?? 0`) versus `certificationExpectedRecords` (`certifications.ts:280-295`) |
| Status is clock-derived, not the stored label | source-verified | `certificationStatusFromState` (`certifications.ts:115-141`)
| `get_certifications` publishes per-application status, days remaining, audit history, skip flag and next seeded audit day | source-verified | `src/farmbench/tools/registry/certification.ts:436-489` |
| Compliance readout lists certification rows with due day and enabling tool | source-verified | `src/farmbench/engine/compliance.ts:973-991` |
| Reinstatement deadline alert is live while suspended | source-verified | `src/farmbench/engine/observe-alerts.ts:686-703` |
| Expiry alert exists but cannot fire because `expiresAt` is never written | source-verified | `observe-alerts.ts:683-694` reads `application.expiresAt`; no writer outside `certifications.ts:937-939` (preserve on reinstate) and `compliance-state.ts` type |

## Complete trace

- **Public tool/action and schema**: observation is part of every tool envelope; `get_certifications` (`phase: '*'`) is the dedicated readout.
- **Registration/availability**: `registry.ts:173`; always available.
- **Handler -> engine mutation**: none (read).
- **Scheduler/Night caller**: alerts derive from persisted application state each observation.
- **Persisted state and invariants**: reads `CertificationApplicationState` fields (`compliance-state.ts:19-36`).
- **Observation/alert**: `salesView.credentials.certifications[]` (`observe-views.ts:1284`), `deadlines` (`certification_expiry`, `certification_reinstatement`), compliance requirements.
- **Ledger/NAV settlement**: none.

## Findings

- **GF-05 (Low)**: `expiresAt` has no enrolment writer, so `expired` status and the expiry alert are unreachable. Fix: either set `expiresAt` from a published term at enrolment (`createCertificationApplication`) or delete the field and the alert branch. Positive regression: an application past its term reports `expired` and can re-enrol. Negative regression: a certified in-term application still reports `certified` and cannot duplicate-enrol.
- **GF-07 (Low)**: `salesView` under-reports the record duty. Fix: call `certificationExpectedRecords(application, definition, clock)` (with the transitional definitions) instead of `annual_record_requirement`. Positive regression: in year 2 the slice shows 2 expected records. Negative regression: year 1 still shows 1.
- Note: "payment day" has no meaning for a certification premium - it is paid at sale - so the absence is documented, not a defect. The suspension-until day is exposed through `get_certifications` only as the reinstatement deadline alert.
