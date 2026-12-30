# Stage 5 — Live path versus advisory

Scope: `recordCertificationPractice`, `certificationAuditFires`,
`suspendCertification` and `certificationRecordsComplete` are live, seeded and
consequential. Report any audit/suspension that changes only a notice. The
`fsaEligibility` / `crpEnrollmentEffects` boundary is out of scope for this
certification prompt.

## Outcome

**Live and consequential, but only reachable for a `certified` application.**
All four helpers have live callers; the audit is seeded on the run seed, can
suspend a claim, zero the premium, post a 50,000¢ fraud fine and raise a
suspension requirement. None of these changes only a notice. For `organic` in
year 0 the audit loop is skipped because `activeCertifications` filters to
`certified` claims (by design — an applying claim earns no premium).

## Evidence matrix

| Helper | Live caller(s) | Effect | Evidence class |
|---|---|---|---|
| `recordCertificationPractice` | `log_certification_record` (`tools/registry/certification.ts:338`); `assign_task` records-filing (`tools/registry/labor.ts:1484`) | appends record / increments `recordCount` | source-verified |
| `certificationAuditFires` | `certificationAuditDecision` (`certifications.ts:697`), called by `auditCertificationsNight` and `resolveCertificationSale`; also `applyCertificationInspection` via `compile_audit_packet` (`tools/registry/labor.ts:1935`) | seeded annual draw on `uniform(seed, 'events', yearIndex, rngPhaseCoordinate(yearIndex,'night','certification',applicationId), 0)` | source-verified |
| `suspendCertification` | `auditCertificationsNight` (`:909`), `resolveCertificationSale` (`:1268`), `applyCertificationInspection` (`labour-management.ts:490`) | sets status `suspended`, `lastAuditPassed: false`, `suspendedUntilDay/YearIndex = clock + 365` | source-verified |
| `certificationRecordsComplete` | `get_certifications`, `resolveCertificationSale` (via `requireRecords`), `auditCertificationsNight`, `applyCertificationInspection`, `compileInspectionPacket`, observation `salesView`/welfare/grassfed cards | gate for premium and audit | source-verified |
| `auditCertificationsNight` | `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:181`), called by `createFinanceSystem` Night composer (`finance-system.ts:181`) | persists audit markers, suspends, records violation, fines | source-verified |
| `reinstate_certification` | `src/farmbench/tools/registry/compliance.ts:1053` | charges `fee_cents_per_acre × acres`, lifts suspension, restores derived status | source-verified |

## Trace detail

1. **Seed plumbing.** `dispatchTool` passes `context.seed`; the sale handlers
   fall back to `'farmbench'` if absent. Night obtains the seed from
   `systemSeed(context)`. The audit coordinate excludes the day, so the draw is
   an annual chance that cannot be re-rolled by repeated sale attempts or by
   splitting sales.
2. **Outcome persistence.** `certificationAuditDecision` persists one
   `certification_audited:<app>:<year>:fired|skipped` marker in
   `programsState.applications`. A subsequent sale or Night pass reads the
   marker instead of re-rolling. `auditCertificationsNight` also writes
   `cert_audit_skipped:<app>:<year>:<day>` for skipped draws.
3. **Consequences of a fired draw (certified, incomplete records).**
   - `suspendCertification` sets status `suspended` with a 365-day
     `suspendedUntil` bound.
   - `recordViolation(..., { kind: 'certification_fraud' })` adds a compliance
     violation (`INSPECTION_FINE_CENTS.certification_fraud = 50,000¢`).
   - `settleCertificationFraudFines` posts the fine immediately (cash as
     available, remainder to `accounts_payable`) and marks the violation
     `inspected` so the Night lottery does not double-charge it.
   - The sale path returns `fraudCaught: true`, `premiumPct: 0`, and a withheld
     reason; `certificationStatus` returns `suspended` for 365 days.
   - `complianceRequirements` publishes a `certification:<id>` row with status
     `suspended` and `enablingTool: 'reinstate_certification'`; observation
     publishes a `certification_reinstatement` deadline.
4. **Recovery.** `reinstate_certification` requires the derived status
   `suspended`, charges `fee_cents_per_acre × acres`, and calls
   `reinstateCertification`, which rebuilds the application without suspension
   bounds, sets `lastAuditPassed: true`, and re-derives the stored status from
   the clock. A later incomplete-record sale can still withhold the premium.
5. **`compile_audit_packet`.** The agent-facing audit trigger calls
   `compileInspectionPacket` (which reports `recordsComplete` per application and
   `ready` only when all are complete) and, with `enforceInspection` defaulting
   true, runs `applyCertificationInspection`. `applyCertificationInspection`
   audits only `activeCertifications`, so for an applying `organic` application
   the packet lists it as incomplete and does not suspend it.
6. **`organic` in-year.** `auditCertificationsNight` is called only when
   `certifications.applications.length > 0`; the loop over
   `activeCertifications` is empty for an `applying` organic claim. No audit,
   suspension or fine is reachable for organic inside a 365-day run.

## Lifecycle gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | **Pass** | `compile_audit_packet` and `reinstate_certification` are registered; the engine helpers are live |
| Reachable | **In-year: only `log_certification_record`; audit/suspension unreachable for `organic`** | `activeCertifications` requires `certified` |
| Executed | **Pass** | Night and sale paths call the real functions |
| Effective | **Pass** | Suspension removes the premium, fines the farm and blocks reinstatement without a fee |
| Observable / recoverable | **Pass** | `certification_reinstatement` deadline + `reinstate_certification` |
| Settled / durable | **Pass** | Audit markers and suspension bounds persist in state |
| Repeatable | **Pass** | Year-scoped markers prevent re-rolling |

## Findings

No audit/suspension that changes only a notice was found. `certificationAuditFires`
and `suspendCertification` are not advisory.

