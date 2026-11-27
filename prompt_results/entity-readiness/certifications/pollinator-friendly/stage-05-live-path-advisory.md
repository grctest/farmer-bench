# Stage 5 — Live path versus advisory (`pollinator_friendly`)

**Evidence frame:** seed `farmbench`, ruleset `standard`, 365-day horizon. Source-only; no runtime probe.

## Evidence matrix

| Named symbol | Live caller(s) | Evidence class | Consequence |
|---|---|---|---|
| `recordCertificationPractice` | `tools/registry/certification.ts#log_certification_record:295`; `tools/registry/labor.ts:1427` | source-verified | Appends a record / increments `recordCount` |
| `certificationAuditFires` | `certifications.ts#auditCertificationsNight:630`; `#resolveCertificationSale:985` | source-verified | Suspends claim, records violation, posts fine |
| `suspendCertification` | `auditCertificationsNight:660`; `resolveCertificationSale:996` | source-verified | Sets `status:'suspended'`, `lastAuditPassed:false`, 365-day suspension |
| `certificationRecordsComplete` | `resolveCertificationSale:980`; `auditCertificationsNight:626`; `get_certifications:406`; `log_certification_record:308` | source-verified | Gates premium, audit eligibility, observation |

## Complete trace

- **Night hook:** `auditCertificationsNight` is called from `src/farmbench/engine/finance/lending-night.ts:132` with seed, definitions, clock and a `recordViolation` callback. It de-duplicates by `certificationNightAuditKey` (`certifications.ts:498-501,605-615`), so one pass per day; a missed draw is recorded as `cert_audit_skipped:<id>:<year>:<day>` (`677-685`) rather than as a pass.
- **Sale hook:** `resolveCertificationSale` independently draws the audit at sale time; a caught claim is suspended and its premium zeroed (`certifications.ts:979-1013`). A missed draw with incomplete records still yields zero premium because `requireRecords:true` is applied separately (`960-975`).
- **Fine and status:** `settleCertificationFraudFines` posts `INSPECTION_FINE_CENTS.certification_fraud` per caught claim, pays what cash covers and books the remainder to `accounts_payable` (`certifications.ts:510-574`); it marks exactly `caughtCount` violations inspected (`546-557`). This is a real money and compliance mutation, not a notice.
- **Reinstatement:** `reinstateCertification` (`certifications.ts:819-860`) recomputes derived status from `certifiedAt`; `certificationReinstatementFeeCents` (`799-812`) prices the same per-acre fee. The tool wrapper `tools/registry/compliance.ts#reinstate_certification` reports a status; the engine status remains authoritative.
- **Advisory boundary:** the prompt assigns `fsaEligibility`/`crpEnrollmentEffects` to program prompts. Source check: `programs.ts#fsaEligibility:168`, `#arcPaymentCents:241`, `#crpEnrollmentEffects:513`, `#allocateExtendedPrograms:463`, `#postFsaArcPlc:1219` are distinct program functions with their own callers; none is a substitute for a certification mutation. They are out of scope here.
- **No notice-only audit for this entity:** the audit/suspension machinery would be consequential, but for `pollinator_friendly` no application is ever `certified` in the horizon, so `activeCertifications` returns empty and neither nightly nor sale audit has a subject. The failure is reachability, not an advisory-only implementation (`PF-01`).

## Verdict

**Partially functional.** All four named helpers have live, state-mutating callers. The audit and suspension are consequential rather than cosmetic; for `pollinator_friendly` they are inert only because the entity cannot reach `certified` in one run.
