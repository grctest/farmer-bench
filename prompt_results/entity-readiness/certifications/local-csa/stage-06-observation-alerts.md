# Stage 6 - Observation and alerts

- Persona: seed `1`, ruleset `realism_v1`, `standard` canonical opening, horizon 365 days / 1,460 ticks.
- Runtime: **not re-probed**. Verdict: **Partial**.

## Question

Do status tools and `buildObservation` disclose `local_csa`'s current status, due dates, eligible acres/crops, payment day and next enabling tool?

## Evidence matrix

| # | Disclosed? | Evidence class | Exact symbol | Result |
|---|---|---|---|---|
| 6.1 | Current status | source-verified | `salesView.credentials.certifications[].status` (`certificationStatusFromState`); `get_certifications.certifications[].status` (`certificationStatus`) | holds, but the two readouts use different authorities (see caveat) |
| 6.2 | Eligible crops | source-verified | `cropIds` in the sales slice; `eligibleCrops`/`eligibleProducts` in `get_certifications` | holds |
| 6.3 | Eligible/enrolled acres | source-verified | no field in `observe-views.ts#buildSalesObservationSlices`, `certification.ts#get_certifications`, or the sale result | **missing** (LCSA-06) |
| 6.4 | Due dates | source-verified | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`: `certification_expiry` only when `expiresAt` exists (no writer); `certification_reinstatement` uses **today** as due day | **partial** (LCSA-10) |
| 6.5 | Payment day | source-verified | no certification payment event exists; the only money is enrolment fee, sale premium, fraud fine and reinstatement fee | **not applicable** (stated, not invented) |
| 6.6 | Next enabling tool | source-verified | sales slice uses `recordsComplete ? get_certifications : log_certification_record`; `get_certifications` uses `status === certified && !recordsComplete ? log_certification_record : get_certifications`; `get_nmp_status` uses stored status | **never `reinstate_certification` when suspended** (LCSA-02) |
| 6.7 | Suspension alert/notice | source-verified | no `suspendCertification` notice writer; observation has only the deadline row and compliance requirement | **missing** (LCSA-02) |
| 6.8 | Audit history and schedule | source-verified | `lastAuditYearIndex`, `lastAuditPassed`, `lastAuditSkipped`, `auditSchedule` in `get_certifications` | holds (schedule is advisory) |
| 6.9 | Dedicated `local_csa` card | source-verified | `welfareCertificationView`, `grassFedCertificationView` only | **missing** (LCSA-14) |
| 6.10 | Expiry obligation in finance readout | source-verified | `src/farmbench/tools/registry/finance.ts` certification loop (`certifiedAt + 365`) | advertises an expiry the engine never enforces (LCSA-10) |

## Full trace

- **Public tool/action.** `get_certifications` (read), `get_observation` (`get_observation` read-only), `get_nmp_status` (compliance requirements), `get_upcoming_obligations` (finance deadlines), `get_market_channels` (channel `requires_certification` + `gateSatisfied`).
- **Schema.** All read tools; `get_nmp_status`/`get_upcoming_obligations` take only read arguments.
- **Registration and availability predicate.** Observe/finance/compliance entries with no certification-domain gate; `get_certifications` is phase `'*'`.
- **Handler.** `buildObservation` → `buildObservationTail` → `buildSalesObservationSlices` (`salesView`) and `namedDeadlines`; `get_certifications` handler; `complianceRequirements`; the finance obligations loop.
- **Engine mutation.** None (reads only).
- **Scheduler/Night caller.** Night notices feed the deadline wall (`observe-alerts.ts#scheduledDeadline`); the certification audit itself writes no notice.
- **Persisted state and invariants.** Reads `extendedSystems.certifications.applications` and `programsState.applications`.
- **Observation/alert.** As in the matrix.
- **Ledger/NAV settlement.** None.

## Findings

- **LCSA-06 (Medium).** Enrolled acres - the denominator of the premium proration - are never disclosed.
- **LCSA-02 (Medium).** A suspension is not announced and the status surfaces name the wrong next tool.
- **LCSA-10 (Low).** Deadline projections disagree with persisted dates (reinstatement due "today"; an expiry that no engine path writes or enforces).
- **LCSA-14 (Low).** No `local_csa` card exists beside the welfare and grass-fed cards, and `get_programs` carries no certification rows; `get_certifications` is the only complete readout.

## Caveat: two status authorities

`salesView`, the welfare/grass-fed cards and `certificationNavCents` derive status through `certificationStatusFromState` (stored `certifiedAt`), while `get_certifications`, the sale gate, the Night audit and the outlet checks use `certificationStatus` (startedAt + catalog `transition_years`). They agree for a catalog-created `local_csa` application today, but can diverge for a legacy application without `certifiedAt` or after a catalog transition-year edit. This is a single-authority drift observation, folded here rather than ranked separately.

