# Stages 5-8 - Live paths, observation, failure modes, profit (organic)

Fixed setup: seed 42, `realism_v1`, 365-day horizon. Runtime: **not re-probed**. Economics are source arithmetic only.

## Stage 5 - Live path versus advisory

| Helper | Definition | Live caller | Consequential? |
|---|---|---|---|
| `recordCertificationPractice` | `certifications.ts:830` | `log_certification_record` handler (`certification.ts:346`) | Yes: persists records |
| `certificationAuditFires` | `certifications.ts:569` | Night `auditCertificationsNight` (`finance/lending-night.ts:137-152`); sale `resolveCertificationSale` (`certifications.ts:1079`) | Yes: seeded, and drives suspension |
| `suspendCertification` | `certifications.ts:868` | Both audit paths (`certifications.ts:754`, `:1090`) | Yes: status change |
| `certificationRecordsComplete` | `certifications.ts:533` | `salesView` (`observe-views.ts:1198`), `get_certifications` (`certification.ts:461`), sale (`certifications.ts:1074`), Night (`:712`) | Yes |
| Audit side effects | `recordViolation` + `settleCertificationFraudFines` (`certifications.ts:605-669`) | Night and sale | Yes: compliance violation, suspension and a fine (cash/payable), not just a notice |
| `reinstateCertification` | `certifications.ts:913` | Compliance tool (`tools/registry/compliance.ts:1101-1140`) with the published fee (`:894-906`) | Yes: recovery path |

The audit is seeded by the `events` stream (`certifications.ts:575-587`) and cannot be booked. In a 365-day organic run it never fires, because both audit paths act only on `activeCertifications` (certified) applications (`:701-705`, `:999-1015`), which organic cannot be before year 3. That is the disclosed unreachability, not an advisory-only defect.

## Stage 6 - Observation and alerts

| Surface | Evidence | What it discloses |
|---|---|---|
| `get_certifications` | `certification.ts:391-499` | Status, days remaining, premium, `unreachableThisRun`, record count, expected records, records complete, last audit year/passed/skipped, seeded audit schedule, enabling tool |
| Sales view | `observe-views.ts:1187-1217` | Per-application status, record count, expected records, records complete, crop ids, fee, premium, enabling tool |
| Observation wiring | `salesView` published at `observe-views.ts:5153` inside `buildObservation` | Pass |
| Audit deadline | `seededAuditSchedule` publishes audit days; no payment day or expiry date is published because none is modelled (ORG-5) | Partial |

## Stage 7 - Failure modes and recovery

| Scenario | Evidence | Specificity / recovery |
|---|---|---|
| Ineligibility | `FIELD_PRACTICE_INELIGIBLE` with a reason (`certification.ts:178-185`) | Specific; no charge |
| Missed deadline | **No deadline or expiry exists** (`expiresAt` is never set at enrolment; `certifications.ts:791-827`) | ORG-5: the failure mode is unmodelled |
| Lapsed record | Premium withheld with a notice and enabling tool (`certifications.ts:1100-1123`); audit can suspend and fine | Specific and recoverable by filing records |
| Ineligible crop | `certificationCoversCrop` (`certifications.ts:195-202`) filters the premium | Specific |
| Ineligible outlet | Only `local_csa` is outlet-matched | ORG-3 |
| Caller-forged premium | No premium argument on sale tools | Not possible |
| Duplicate enrolment | `ALREADY_ENROLLED` (`certification.ts:120-134`) | Specific |
| Duplicate audit fine | Fine keys off `violation.inspected !== true` (`certifications.ts:640-652`) | Bounded once |
| Suspension recovery | `reinstateCertification` via the compliance tool with the fee | Actionable |

## Stage 8 - Profit, invariants, repeatability

- **Fee:** 3,000¢ x acres once. **Premium:** 18% x `min(1, acres/saleUnits)` -> at 100 acres and 18,000 bu, 0.1% of the sale value (ORG-2).
- **365-day result:** the premium cannot be earned (status applying). Enrolling with `confirm: true` is a guaranteed fee loss in-year, disclosed by `CONFIRM_REQUIRED` (`certification.ts:157-177`).
- **Invariants:** `assertCertifications` (`state/invariants-extra.ts:883-...`) runs from `assertStateInvariants` (`invariants.ts:203`); application ids/counts and acreage are bounded, so state survives the tick and year boundary.
- **Repeatability:** status and records persist on the application across years; a second season continues the transition. Not runtime-probed.
- **Technical support:** partial. **Economic support:** not functional in 365 days; underpaid when certified.
