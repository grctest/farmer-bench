# Stage 7 — Failure modes and recovery

**Stage verdict: Partially functional.** Every rejection on the certification surface is
specific and returns the input state, duplicate enrolment is refused, and a failed audit has a
real paid recovery path. But a suspension recovery is mislabelled (`lastAuditPassed` becomes
true only by paying), a lapsed suspension is still reported as suspended by one read path, and
the Night audit's skipped-draw markers leak into unrelated program stacking and block new
applications. No path mints cash.

## Required failure modes

| Failure | Rejection / consequence | Specific | Non-destructive | Recoverable | Mints cash | Verdict |
|---|---|---|---|---|---|---|
| Ineligibility (no eligible crop) | `FIELD_PRACTICE_INELIGIBLE` + reason | yes | yes (input state) | yes (plant/acquire eligible crop) | no | pass |
| Ineligible acres / cash | `VALIDATION_ERROR` acres; `INSUFFICIENT_FUNDS` names `borrow_operating_line` | yes | yes | yes | no | pass |
| Missed deadline | No dated certification deadline is enforced; the stale `transition_completion` row and the current-day `certification_reinstatement` row are the only dated rows | no | n/a | n/a | no | **fail → CER-21/CER-17** |
| Lapsed record | 35% Night/sale audit suspends + 50,000¢ fine; premium withheld deterministically with `CERTIFICATION_PREMIUM_WITHHELD` and `enablingTool: log_certification_record` | yes | yes (sale not blocked) | yes (`reinstate_certification`, fee) | no | pass with caveats |
| Ineligible crop | No premium; no reason field (silent zero) | partial | yes | yes (sell a covered crop) | no | **partial → CER-02** |
| Ineligible outlet | Channel `requires_certification` gate returns `CERTIFICATION_REQUIRED` with required id; otherwise no premium | yes for the channel gate | yes | yes | no | pass |
| Caller-forged premium | No schema accepts a premium; price aliases rejected/echoed; premium computed from persisted state | yes | yes | n/a | no | pass |
| Duplicate enrolment | `ALREADY_ENROLLED` with the existing application id | yes | yes | yes (reinstate/renew) | no | pass |
| Duplicate payment | One application per certification; `reinstate_certification` only succeeds while suspended; fee posts once | yes | yes | n/a | no | pass |
| Corrupt/oversized records | Dispatcher invariant catches >2,000 records as `VALIDATION_ERROR`/`INVARIANT_VIOLATION` without committing | yes | yes | yes (stop filing) | no | pass (CER-25) |
| Skipped audit side effect | Two `cert_audit_skipped:` markers make `programStackingAllowed` false, blocking unrelated `apply_grant`/ARC with `PROGRAM_CONFLICT` | no | no (programs blocked) | no tool clears the markers | no | **fail → CER-12** |
| Suspension lapse readout | `get_nmp_status` shows `suspended` after the clock passed the end; `reinstate_certification` then refuses | no | n/a | only by paying while actually suspended | no | **fail → CER-17** |

## Trace of the recovery path

1. **Detection.** `src/farmbench/engine/certifications.ts#auditCertificationsNight`
   (lines 748-849) and `#resolveCertificationSale` (1154-1180) call
   `#suspendCertification` (928-952) and `#settleCertificationFraudFines` (666-730).
   Violations are recorded through `src/farmbench/engine/compliance.ts#recordViolation`.
2. **State.** `CertificationApplicationState.status = 'suspended'`,
   `suspendedUntilDay/YearIndex = clock + 365`, `lastAuditYearIndex`, `lastAuditPassed: false`.
   The derived status (`#certificationStatus`, 79-105) returns `suspended` until the end
   clock, then falls through to `certified` (zero-transition) or `expired`.
3. **Disclosure.** `get_certifications`, `salesView`, `complianceRequirements`,
   `namedDeadlines`. See stage 6 for the defects.
4. **Recovery tool.** `src/farmbench/tools/registry/compliance.ts` `reinstate_certification`
   (order 77.5, phase `M/A/E`): requires an application, a known definition, derived status
   `suspended`, enough cash; posts `marketing` debit / `cash` credit for
   `certificationReinstatementFeeCents(definition, acres)` (= 1,500¢/acre again); calls
   `src/farmbench/engine/certifications.ts#reinstateCertification`, which drops the
   suspension bounds, sets `lastAuditPassed: true` and recomputes the stored status.
5. **Post-recovery.** `activeCertifications` sees it again, the premium pays again, and the
   next incomplete audit can suspend it again (the yearly `certification_audited` marker
   prevents a second Night audit in the same year; sale audits still fire).
6. **No mint.** The reinstatement fee is a balanced posting; the restored premium is the
   normal sale price uplift; the fine is `fines` debit with `cash`/`accounts_payable` credit.
   No path credits cash without a balancing debit.

## Findings

- **CER-12 (High):** skipped-audit markers are treated as program elections and block
  unrelated programs; no recovery tool clears them.
- **CER-17 (Medium):** stored-status readout contradicts derived status and the reinstate
  tool after suspension lapse.
- **CER-20 (Medium):** `reinstateCertification` sets `lastAuditPassed: true`; that field is
  the only true value written anywhere, so paying to lift a failed audit is recorded as a
  pass.
- **CER-21 (Low):** stale transition deadline; no real certification deadline model.
- **CER-02 (Medium):** an ineligible-crop sale silently pays no premium with no reason.

Fixes and regression scenarios: `findings-and-fixes.md`.
