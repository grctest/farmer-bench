# Stage 5 - Booking, lead time and capacity

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

There must be no bookable inspector capacity (seeded audits only), no invented
per-agent slot limit on a program, and repeat enrollment must be idempotent.
Per-acre cost arithmetic must be integer cents, and a second enrollment must
not double-charge or stack premiums improperly.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| No `hire_inspector` | Repository search finds no such tool/handler/alias; audits are seeded draws | source-verified |
| But an audit can be triggered on demand | `src/farmbench/tools/registry/labor.ts:1863-1934` `compile_audit_packet` defaults `enforceInspection` to true and calls `applyCertificationInspection` (`src/farmbench/engine/labour-management.ts:442-505`), which runs the same seeded draw and suspends caught applications | source-verified (CERT-09) |
| No per-agent slot limit | `apply_certification` has no capacity counter or `available` predicate; the only per-program limit is one non-expired application per program (`registry/certification.ts:122-136`) | source-verified |
| Repeat enrollment idempotent | A second `apply_certification` for the same program returns `ALREADY_ENROLLED` with the existing id and no state change (`:130-136`) | source-verified |
| Integer-cent fee | `createCertificationApplication`: `Math.round(fee_cents_per_acre * acres)` then a safe-integer check (`certifications.ts:858-866`) | source-verified |
| Fee can round to zero | `acres` need only be finite and > 0 (`:858-860`); `Math.round(1500 * 0.0001) = 0`; `postLedgerEntry` rejects zero-amount entries (`ledger.ts:664-686`), so the handler throws and dispatch returns `HARNESS_ERROR` (`tool-codes.ts:1017-1031`) | source-verified (CERT-19) |
| No double charge | `ALREADY_ENROLLED` returns before any ledger post; reinstatement after success returns `VALIDATION_ERROR` (not suspended) | source-verified |
| Premium stacking | `certificationPremiumPct` takes `best = Math.max(...)` over active programs (`:294-333`); premiums do not sum, but each enrollment fee is charged separately | source-verified |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `apply_certification`, `reinstate_certification`, `compile_audit_packet` | source-verified |
| Exact schema | apply: acres (number, exclusiveMinimum 0), confirm, certification aliases. reinstate: generated schema with applicationId/application_id. packet: generated schema admitting `enforceInspection` (`docs/reference/tools/labor-3.json`) | source-verified; committed-artifact |
| Registration / availability predicate | `M/A/E`; no capacity predicate; packet is an ordinary labor entry | source-verified |
| Handler | `certification.ts#certificationToolEntries`; `compliance.ts#complianceToolEntries`; `labor.ts#laborToolEntries` | source-verified |
| Engine mutation | `createCertificationApplication`; fee `postLedgerEntry`; `reinstateCertification`; `applyCertificationInspection` | source-verified |
| Scheduler/Night caller | None for enrollment; the packet is a same-day tool call, independent of Night | source-verified |
| Persisted state and invariants | New `CertificationApplicationState` appended; `feeCents` safe integer; `assertCertifications` checks acres > 0 and fee >= 0 | source-verified |
| Observation / alert | apply returns applicationId, feeCents, transitionYears, daysRemaining, premiumPct, annualRecordRequirement, expectedRecords; packet returns draw ids and the seed | source-verified |
| Ledger / NAV settlement | `marketing` debit / `cash` credit once at enrollment; NAV +fee once certified | source-verified |
| Exact source symbols | `certifications.ts#createCertificationApplication`, `#certificationReinstatementFeeCents`; `registry/certification.ts#certificationToolEntries`; `labor-management.ts#applyCertificationInspection` | source-verified |
| Evidence class | source-verified | - |

## Assessment

**Partial.** There is no inspector to hire and no per-program slot limit;
repeat enrollment is idempotent and the fee is exact integer cents debited
once. However, the claim that audits cannot be booked is contradicted by
`compile_audit_packet`, which runs the certification draw on demand in
`M/A/E` with no fee, no fraud fine and no violation record (CERT-09) - it is an
audit trigger, not a hire, but it is an on-demand audit surface. The fee
arithmetic also has a boundary fault: a positive but tiny acreage rounds the
fee to 0 and the zero-amount ledger post becomes a `HARNESS_ERROR` instead of a
validation refusal (CERT-19). Enrollment acreage is caller-chosen up to total
farm acres with no tie to the covered crop or herd, which feeds the economic
findings (CERT-10, CERT-11).
