# Stage 6 - Observation and alerts

Verdict: **Partially functional**.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| The sales slice publishes status, counts, completeness, crops, premium and enabling tool | source-verified | `src/farmbench/engine/observe-views.ts:855`, `:1187-1216`, `:5153` |
| Status is clock-derived | source-verified | `certificationStatusFromState` (`src/farmbench/engine/certifications.ts:115-141`) |
| `expectedRecords` uses the bare annual requirement | source-verified | `observe-views.ts:1196-1197` versus `certificationExpectedRecords` (`certifications.ts:280-295`) |
| `get_certifications` publishes audit history, skip flag and next seeded audit day | source-verified | `src/farmbench/tools/registry/certification.ts:436-489` |
| Compliance rows carry a due day and enabling tool | source-verified | `src/farmbench/engine/compliance.ts:973-991` |
| Reinstatement alert is live; expiry alert cannot fire | source-verified | `src/farmbench/engine/observe-alerts.ts:683-703`; no `expiresAt` writer |
| Enrolment prerequisites are discoverable from the tool description | source-verified | `certification.ts:86` (state-gated on habitat/grazing/welfare); the precise low-drift ticket fields are in `spray_field`'s description (`src/farmbench/tools/registry/field-work.ts:374`) |

## Complete trace

- **Public tool/action**: observation on every envelope; `get_certifications` (`phase: '*'`).
- **Registration/availability**: `registry.ts:173`; always available.
- **Handler -> engine mutation**: none.
- **Scheduler/Night caller**: alerts derive from persisted state.
- **Persisted state and invariants**: reads `CertificationApplicationState`.
- **Observation/alert**: `salesView.credentials.certifications`, deadlines, compliance rows.
- **Ledger/NAV settlement**: none.

## Findings

- **PF-07 (Low)**: three small readout/accounting drifts. Fix: use `certificationExpectedRecords` in `observe-views.ts:1196-1197`; write or delete `expiresAt` (`certifications.ts:85-99`, `observe-alerts.ts:683-694`); value a certification at zero in NAV (`scoring.ts:893-904`) or document the intangible.
  - Positive regression: year 2 shows 2 expected records; a past-term application reports `expired`; enrolment moves NAV only by cash.
  - Negative regression: year 1 shows 1; an in-term application stays `certified`; suspension still shows a negative penalty.
