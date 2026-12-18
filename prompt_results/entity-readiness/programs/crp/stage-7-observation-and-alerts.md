# Stage 7 — Observation and alerts (`crp`)

**Verdict: Partial.** After enrollment, `get_programs` and `buildObservation` publish the CRP term, payment month/day, cap and a rental deadline. Before enrollment they disclose nothing about CRP eligibility or timing, and the enrolled-state readout omits the once-guard, the paid/remaining-cap amount and a correct next enabling tool.

Evidence frame: seed `1`, `standard`, default opening, 365-day horizon (recorded, not executed). All current claims are **source-verified**; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `get_programs` registered once, phase `*`, read-only | `tools/registry/observe.ts#get_programs:1301-1413` | source-verified | Pass |
| Enrolled-state CRP terms published | `observe.ts:1385-1406` (`parcels`, `contractLengthYears`, `paymentMonth`, `paymentDay`, `annualCapCents`) | source-verified | Pass |
| `buildObservation` publishes CRP rental deadline when enrolled | `engine/observe-alerts.ts:1014-1016` (`crp:rental`, `crpPaymentDay()`, `enroll_crp`) | source-verified | Pass |
| Eligibility disclosed pre-enrollment | `observe.ts#get_programs:1310-1378` (CRP row gated on `crpParcels.length>0`); only `apply_grant` lists `eligibleParcels` on a CRP attempt (`programs.ts:521-542`) | source-verified | **Fail (CRP-05)** |
| Once-guard / payment amount / remaining cap disclosed | `observe.ts:1382` spreads raw `funds`; no typed `crpPaidForYear`/`annualPaymentCents`/`remainingCapCents` field | source-verified | **Fail (CRP-06)** |
| CRP rental deadline enabling tool is actionable | `observe.ts:1397-1402` `enablingTool: 'get_programs'` (read tool); `observe-alerts.ts:1015` names `enroll_crp` | source-verified | **Fail (CRP-06)** |
| Enrolled parcel hint names correct next tool | `engine/observe-views.ts:1695-1705` maps `crp:` → `enroll_crp` even when already enrolled | source-verified | **Low drift (CRP-09)** |
| Breach notice observable | `transfers-night.ts:409-415`; `observe-alerts.ts:4480` `CRP_BREACH → enroll_crp`; `CRP_COVER` tool code at `tools/tool-codes.ts:586` (`CRP_BREACH` is a notice code, not a tool result code) | source-verified | Pass |

## Complete trace

- **Exposed** — `get_programs` (order 30, `*`) and the `get_observation` surface carry the CRP views; both are provider-visible and phase-agnostic. `source-verified`.
- **Reachable** — any phase; a pre-enrollment agent can call `get_programs` but receives no CRP row, so it cannot learn the payment day or eligible parcels there. `source-verified`.
- **Executed** — `get_programs` builds an FSA section for each `arc_plc:` election crop, then a single CRP section only when at least one `crp:` application exists (`observe.ts:1375-1407`). `buildObservation` adds the `crp:rental` deadline only when a `crp:` application exists (`observe-alerts.ts:1014-1016`). `source-verified`.
- **Effective** — published terms derive from `CALIBRATED_PROGRAMS.crp`, `crpPaymentDay()` and the persisted applications; no caller label is trusted. `source-verified`.
- **Observable and recoverable** — missed enrollment, conflict, missing report and breach all have specific codes/notices; recovery via `enroll_crp`/`file_acreage_report`/`unenroll_crp`. The typed once-guard readout and correct next-tool hints are missing (CRP-06). `source-verified`.
- **Settled and durable** — observations are projections; the underlying `funds.crp_paid:<year>` marker is spread untyped at `observe.ts:1382`. `source-verified`.
- **Repeatable and economical** — year-scoped markers could be projected per year but are not; economics open. `source-verified` / `not verifiable`.

## Findings at this stage

- **CRP-05 (Medium)** — pre-enrollment CRP eligibility/timing is undisclosed (only discoverable by an attempted `apply_grant`), and late enrollment after the sweep silently forfeits the year.
- **CRP-06 (Low)** — once-guard/payment readout gaps and a read-tool `enablingTool` on the rental deadline.
- **CRP-09 (Low)** — stale enrolled-parcel hint pointing back to `enroll_crp`.

## Resolved since prior audit

- Prompt note "get_programs publishes the CRP payment day for enrolled state" — **confirmed current** at `observe.ts:1395-1400`, plus `observe-alerts.ts:1015` — do not re-report the enrolled-state disclosure as open. The findings above are the remaining pre-enrollment and typed-readout gaps.
- Prior F-04's "deadline/readout gaps" is re-verified and narrowed to CRP-05/CRP-06 rather than restated wholesale (`historical` lead, current source re-derived).
