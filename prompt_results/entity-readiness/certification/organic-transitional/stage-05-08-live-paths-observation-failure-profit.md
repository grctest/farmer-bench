# Stages 5-8 - Live paths, observation, failure modes, profit (organic_transitional)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. Economics are source arithmetic only.

## Stage 5 - Live path versus advisory

| Helper | Live caller | Consequential? |
|---|---|---|
| `recordCertificationPractice` (`certifications.ts:830`) | `log_certification_record` (`certification.ts:346`) | Yes |
| `certificationAuditFires` (`:569`) | Night audit (`finance/lending-night.ts:137-152`), sale (`certifications.ts:1079`) | Yes, seeded |
| `suspendCertification` (`:868`) | Both audit paths | Yes |
| `certificationRecordsComplete` (`:533`) | Sales view, status tool, sale, Night | Yes |
| Fine settlement | `settleCertificationFraudFines` (`certifications.ts:605-669`) posts to `fines` and cash/payable | Yes, not only a notice |
| Reinstatement | `reinstateCertification` (`:913`) through the compliance tool (`tools/registry/compliance.ts:1101-1140`) with the fee (`:894-906`) | Yes |

The audit is reachable in-year because a 0-year application is certified immediately (`certifications.ts:812-821`), so `activeCertifications` includes it.

## Stage 6 - Observation and alerts

`get_certifications` (`certification.ts:391-499`) publishes status, days remaining, premium, record count/expected/complete, last audit year/passed/skipped, seeded audit schedule and enabling tool. `salesView` (`observe-views.ts:1187-1217`) publishes status, record count, expected records, records complete, crop ids, fee, premium and enabling tool, and is part of `buildObservation` (`:5153`). No expiry/payment day is published because none is modelled (OT-4).

## Stage 7 - Failure modes and recovery

| Scenario | Evidence | Specificity / recovery |
|---|---|---|
| Ineligibility | `FIELD_PRACTICE_INELIGIBLE` (`certification.ts:178-185`) | Specific; no charge |
| Missed deadline | No deadline/expiry exists (`expiresAt` never set, `certifications.ts:791-827`) | OT-4 (Low) |
| Lapsed record | Premium withheld + notice + enabling tool; audit suspension and fine | Recover by filing records; reinstate via compliance tool |
| Ineligible crop | `certificationCoversCrop` filters the premium | Specific |
| Ineligible outlet | Only `local_csa` matched | OT-2 |
| Caller-forged premium | No premium argument | Not possible |
| Duplicate enrolment | `ALREADY_ENROLLED` | Specific |
| Duplicate fine | Keyed on `violation.inspected !== true` (`certifications.ts:640-652`) | Bounded |

## Stage 8 - Profit, invariants, repeatability

- **Fee:** 1,500¢ x acres once. **Premium:** `9% * min(1, acres/saleUnits)` per sale (OT-1).
- **365-day result:** reachable and payable (unlike `organic`), but the premium is a small fraction of the advertised 9% at normal volumes; the fee is not prorated, so the first season can easily be net-negative.
- **Invariants:** `assertCertifications` (`state/invariants-extra.ts:883`) from `assertStateInvariants` (`invariants.ts:203`).
- **Repeatability:** the application persists across years; without expiry it never needs renewal (OT-4), so a second season reuses the same certification.
- **Technical support:** partial. **Economic viability: not verifiable** without a fixed-seed run; the source arithmetic is unfavourable.
