# Stage 8 - Cancellation, penalties and failure modes

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

Lapsing a program, failing an audit and a false-claim suspension must have
defined, non-destructive outcomes, with `reinstate_certification` as the
recovery path. A failed path must not mint a premium, clear a suspension
without cause, or leave a charge with no certificate.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Voluntary lapse / cancellation | No `cancel_certification`, `withdraw_certification` or equivalent tool exists in `src/`; `expiresAt` is read by `certificationStatus` (`src/farmbench/engine/certifications.ts:93-98`, `:127-132`) and preserved by reinstatement (`:998-1000`) but is **never written** by any path; `apply_certification` returns `ALREADY_ENROLLED` for any non-expired application (`registry/certification.ts:122-136`) | source-verified (CERT-12) |
| Failure outcome defined | Caught claim: suspension 365 days, 50,000 c fine, `certification_fraud` violation, NAV `-fee` (`certifications.ts:815-831`, `:1205-1211`; `scoring.ts:861-870`) | source-verified |
| Recovery path | `reinstate_certification` charges `fee_cents_per_acre * acres`, requires derived suspended status, and clears the suspension bounds (`registry/compliance.ts:1084-1186`; `certifications.ts:974-1015`) | source-verified |
| Suspension auto-lapses | `certificationStatus` returns `suspended` only before `suspendedUntil`; afterwards it returns certified/applying (`certifications.ts:84-105`), documented at `lat.md/compliance-trade.md:29` | source-verified |
| Lapsed label is never cleared | No tick or tool rewrites the stored `status`; `complianceRequirements` reads the stored label (`src/farmbench/engine/compliance.ts:972-989`) and the reinstatement alert keys on `suspendedUntilDay` (`observe-alerts.ts:772-781`); `reinstate_certification` rejects once the derived status is not suspended (`registry/compliance.ts:1089-1104`) | source-verified (CERT-13) |
| Reinstatement without records | The tool requires cash and suspended status but no records; it sets `lastAuditPassed: true` although no audit passed (`certifications.ts:1004-1012`) | source-verified (CERT-18) |
| No premium mint on failure | Incomplete records pay 0 whatever the draw; suspended applications are inactive (`certifications.ts:1132-1150`, `:246-269`) | source-verified |
| No charge without a certificate | Enrollment posts the fee only after the practice gate and cash check, and the application is appended in the same state (`registry/certification.ts:180-230`); the unreachable-transition confirm path deliberately charges for a certificate that cannot pay in-year | source-verified |
| Suspension cannot be cleared "without cause" | Only by paying the full fee (tool) or by the clock lapsing 365 days later (auto), both with no record requirement | source-verified |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `reinstate_certification`, `apply_certification`, `log_certification_record`, `get_certifications`; no cancel tool | source-verified |
| Exact schema | reinstate: generated mutation schema with applicationId/application_id (no `id`, no required); apply: acres, confirm, answers, notes | source-verified |
| Registration / availability predicate | `M/A/E`; no predicates | source-verified |
| Handler | `src/farmbench/tools/registry/compliance.ts:1039-1190`; `certification.ts:83-253` | source-verified |
| Engine mutation | `suspendCertification`, `reinstateCertification`, `certificationStatus`, `certificationReinstatementFeeCents`, `settleCertificationFraudFines` | source-verified |
| Scheduler/Night caller | `auditCertificationsNight` suspends at Night; no Night reconciliation of stored status | source-verified |
| Persisted state and invariants | `status`, `suspendedUntilDay/YearIndex`, `lastAuditYearIndex/Passed`, `records[]`; `assertCertifications` admits the stale combination because it only checks the status is one of the four labels (`invariants-extra.ts:907-929`) | source-verified |
| Observation / alert | `get_certifications` derives status; `get_nmp_status` uses stored status; reinstatement alert fires while `suspendedUntilDay` exists, even after lapse | source-verified |
| Ledger / NAV settlement | Fine and reinstatement fee post once; NAV `-fee` while suspended | source-verified |
| Exact source symbols | `certifications.ts#certificationStatus`, `#reinstateCertification`, `#suspendCertification`; `registry/compliance.ts#complianceToolEntries` | source-verified |
| Evidence class | source-verified | - |

## Assessment

**Partial.** Failure and false-claim outcomes are defined and non-destructive
to the rest of the farm, and reinstatement is a working paid recovery. The gaps
are on exit and reconciliation: a program can never be cancelled or allowed to
expire (`expiresAt` is dead), so once enrolled the only exit is a seeded
suspension and the only re-entry is a paid reinstatement (CERT-12); and the
stored status is not reconciled when a suspension lapses by clock, leaving a
permanent `suspended` label that `get_nmp_status` and the alert surface keep
showing while sales already pay the premium and the reinstatement tool refuses
because the derived status is no longer suspended (CERT-13). Reinstatement also
records `lastAuditPassed: true` without an audit (CERT-18).
