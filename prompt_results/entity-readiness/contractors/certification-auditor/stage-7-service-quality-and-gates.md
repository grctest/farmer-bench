# Stage 7 — Service quality and gates

**Question.** Do `certificationAuditFires` and `auditCertificationsNight` actually run at Night, does `certificationRecordsComplete` check real records, do suspension and reinstatement flip persisted status, and is a false claim caught?

**Stage verdict.** **Partially functional.** The Night hook is wired (the historical CE-12 gap is closed), but it is invoked with an empty catalog and therefore audits only the hardcoded `organic_transitional` fallback. Records are a counter, not evidence. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Night system actually calls the audit hook | `createFinanceSystem.run` (`finance-system.ts:94-144`) calls `settlementSweepsNight` at `:137`; `settlementSweepsNight` (`lending-night.ts:94-129`) calls `auditCertificationsNight` at `:119-126` when applications exist | source-verified | Executed ✓ |
| Night reaches it only once per day | marker `certificationNightAuditKey` (`certifications.ts:261-263`) checked at `:293-301` and appended at `:339-343` | source-verified | Repeatable ✓ |
| Wrong definition set for Night audit | `lending-night.ts:121` → `certificationsWithTransitional([])` ⇒ `[ORGANIC_TRANSITIONAL_DEFINITION]` only (`certifications.ts:123-132`); `activeCertifications:165-169` skips definitions not found | source-verified | Executed ✗ (CA-01) |
| Audit probability actually applied | `certificationAuditFires:245-257`, drawn with `seed=ctx.seed` (`systemSeed:2-4`) and `clock.phase='night'` | source-verified | Effective ✓ (only 1 program at Night) |
| Records completeness is a counter check | `certificationExpectedRecords:208-223`, `certificationRecordsComplete:226-236` compare `application.recordCount` to an integer expectation; `recordCertificationPractice:390-408` only increments | source-verified | Effective ✗ (CA-03) |
| Suspension mutates persisted status | `suspendCertification:411-433` writes `status`, `lastAudit*`, `suspendedUntil*` | source-verified | Effective ✓ |
| Reinstatement mutates persisted status | `reinstateCertification:455-496` recomputes derived status; tool `compliance.ts:909-1034` posts fee then calls it | source-verified | Recoverable ✓ |
| Failed audit reduces status, not just notice | `auditCertificationsNight:310-335` calls `suspendCertification` and `recordViolation`; `resolveCertificationSale:563-589` does the same at sale | source-verified | Effective ✓ |
| Deterministic inspection bypass exists | `compile_audit_packet` (`labor.ts:1343-1394`) → `applyCertificationInspection` (`labour-management.ts:422-449`) suspends without a draw | source-verified | Effective ✗ (CA-09) |

## Full trace

- **Public tool/action + exact schema.** No agent tool "runs an audit" by name; the audit is a Night system effect plus a sale-time side effect. `compile_audit_packet` is the only tool that explicitly enforces an inspection (`enforceInspection`, default true).
- **Registration / availability predicate.** Night system is unconditional in `createStandardSystems` (`systems.ts:152,207-215`); `runTick` (`tick.ts:80-105`) runs all systems and then `assertStateInvariants`. Certification tools are phase-filtered as in stage 1.
- **Handler.** `auditCertificationsNight.invoke` inputs: state, definitions, seed, clock, `recordViolation` (`certifications.ts:279-291`); caller supplies all of them at `lending-night.ts:119-125`.
- **Engine mutation.** Night pass suspends incomplete active claims, records `certification_fraud` violations and stamps the dedupe marker in `programsState.applications`.
- **Scheduler / Night caller.** Exact chain: `runTick:99-101` → `createFinanceSystem.run:137` → `settlementSweepsNight:119-126` → `auditCertificationsNight:279` → `certificationAuditFires:239` / `suspendCertification:411` / `recordViolation:814`. `inspectionLotteryNight` runs earlier at `finance-system.ts:129`.
- **Persisted state + invariants.** `extendedSystems.certifications` and marker strings in `programsState.applications` (`state/types.ts:392`); `assertCertifications:672-704`; persisted reads revalidate at `snapshot-storage.ts:344`.
- **Observation / alert.** `AUDIT_PASSED`/`AUDIT_FAILED` notices from `compile_audit_packet`; `CERTIFICATION_PREMIUM_WITHHELD` from sale audit; `get_certifications` reports `lastAuditYearIndex`/`lastAuditPassed` (`registry/certification.ts:273-274`) — the Night audit does not write those fields, so Night audit history is not observable there.
- **Ledger / NAV settlement.** No fine posted by `auditCertificationsNight` itself; only the later probabilistic inspection lottery fine.
- **Exact source symbols.** `auditCertificationsNight:279`, `certificationNightAuditKey:261`, `certificationAuditFires:239`, `settlementSweepsNight:94`, `createFinanceSystem:86`, `compile_audit_packet:1343`, `applyCertificationInspection:422`.
- **Evidence class.** source-verified; runtime not re-probed.

## Gaps and fixes

`CA-01` (Night definition set), `CA-03` (counter records), `CA-09` (probability bypass), plus new sub-gap: Night audit does not update `lastAudit*` fields — folded into `CA-01` fix.
