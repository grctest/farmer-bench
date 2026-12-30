# 4. Worst time to engage and audit consequences

**Stage verdict: PASS (source-verified) — incomplete records fail closed and a false claim cannot be paid.**

`certificationRecordsComplete` is a live gate used by the premium resolver, the readouts and the Night audit. A claim with incomplete records is paid 0% and enters the seeded audit; if the draw fires it is suspended, a `certification_fraud` violation is recorded and a 50,000¢ fine is posted (cash, remainder to accounts payable). No path pays a premium on an incomplete claim.

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Completeness gate | Requires status `certified`, positive `annual_record_requirement`, and at least that many shape-valid dated records for every year from `startedAt.yearIndex` to `clock.yearIndex` | `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | source-verified |
| Record evidence | `certificationRecordHasEvidence` requires fieldId or herdId, non-empty kind, day 1..365, yearIndex ≥ 0; the handler also requires a completed field/herd work order matching day+year | `certifications.ts#certificationRecordHasEvidence`, `#certificationEvidenceCorroborated`; `registry/certification.ts#log_certification_record` | source-verified |
| Premium gate | `certificationPremiumPct` with `requireRecords: true` skips incomplete claims; `resolveCertificationSale` sets `premiumPct` from the filtered read and emits `CERTIFICATION_PREMIUM_WITHHELD` with the offending application ids | `certifications.ts#resolveCertificationSale` | source-verified |
| Audit on incomplete | `certificationAuditDecision` reuses the persisted annual draw; `resolveCertificationSale` and `auditCertificationsNight` suspend on a fired draw | `certifications.ts` lines 700–733, 1240–1275 | source-verified |
| Suspension | Sets `status: 'suspended'`, `lastAuditPassed: false`, `suspendedUntilDay/YearIndex` (+365 days), records a `certification_fraud` violation | `certifications.ts#suspendCertification`; `compliance.ts#recordViolation` | source-verified |
| Fine | `INSPECTION_FINE_CENTS.certification_fraud = 50_000`; `settleCertificationFraudFines` posts a balanced `fines` debit with cash/payable credits and marks the violation `inspected: true` | `certifications.ts#settleCertificationFraudFines`; `compliance.ts` | source-verified |
| Double-charge guard | Marking `inspected: true` prevents the Night inspection lottery (`compliance-night.ts#inspectionLotteryNight`) from re-fining the same violation | `compliance-night.ts` | source-verified |
| Sale while suspended | Suspended applications are excluded from `activeCertifications` → 0 premium; `sell_direct` channel gate rejects with `CERTIFICATION_REQUIRED` where the channel requires that program | `certifications.ts#activeCertifications`; `market-channels.ts` | source-verified |
| Duplicate evidence exploit | Two identical records can satisfy `annual_record_requirement` | `certifications.ts#recordCertificationPractice` | source-verified → CA-03 |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | `log_certification_record`, `get_certifications` |
| Reachable | PASS | source-verified | Evidence requires real completed work; correct agent can file it |
| Executed | PASS (source-read) | source-verified | Completeness, suspension, violation, fine all wired |
| Effective | PASS | source-verified | Incomplete claim pays 0; fired draw suspends and fines |
| Observable | PARTIAL | source-verified | Sale path returns withheld reason + enabling tool; Night suspension emits no notice (CA-08) |
| Settled/durable | PASS | source-verified | Fine uses `postLedgerEntry`; suspension persisted |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe |
