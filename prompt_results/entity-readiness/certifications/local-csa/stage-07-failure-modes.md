# Stage 07 — Failure modes and recovery

**Verdict: Partially functional (source-verified).** The main rejections are specific, non-destructive and mostly recoverable without minting cash. Reinstatement loses persisted records (**LC-01**), the suspended-claim next tool is misleading (**LC-02**), and the engine still admits a bare boolean outlet flag (**CER-12**).

## Failure-mode matrix

| Scenario | Trigger | Code / response | State / ledger effect | Recovery / next tool | Symbol — evidence |
|---|---|---|---|---|---|
| Unknown program | `apply_certification` with an unknown id | `UNKNOWN_CERTIFICATION {certificationId}` | none | choose an id from `get_certifications` | `tools/registry/certification.ts` lines 103–116 — source-verified |
| No eligible crop | no `local_csa` crop in `baseAcres`/`cropStand`/`fieldHistory` | `FIELD_PRACTICE_INELIGIBLE {certificationId, reason}` | none | plant/hold eligible crop acreage, then re-apply | `certifications.ts#certificationPracticeReady` — source-verified |
| Acres invalid | acres ≤ 0 or > total field acres | `VALIDATION_ERROR {acres, totalAcres}` | none | resupply `acres` within the farm | `tools/registry/certification.ts` lines 143–156 — source-verified |
| Insufficient fee cash | cash < 800 × acres | `INSUFFICIENT_FUNDS {enablingTool: borrow_operating_line, requiredCents}` | none | `borrow_operating_line` / `sell_*` / retry | same, lines 198–203 — source-verified |
| Duplicate enrolment | any non-expired `local_csa` application | `ALREADY_ENROLLED {certificationId, applicationId}` | none | use the existing application; if suspended use `reinstate_certification` | same, lines 117–141 — source-verified |
| Unreachable transition | only multi-year programs (not `local_csa`) | `CONFIRM_REQUIRED` unless `confirm:true` | none when unconfirmed | pass `confirm:true` (explicit) | same, lines 164–178 — source-verified |
| Ineligible crop sale | `winter_wheat` (not in `local_csa.crop_ids`) at `food_hub` | sale succeeds at the 8% channel premium; 12% not applied | normal sale ledger; no premium | add a covered crop to the claim | `certifications.ts#certificationCoversCrop` — source-verified |
| Ineligible outlet | selling outside `food_hub` | sale proceeds; `local_csa` filtered (0% premium) | normal sale ledger | sell to a declaring outlet | `certifications.ts#resolveCertificationSale` outlet filter — source-verified |
| Outlet requires cert, not certified | `sell_direct` on `food_hub` without an active `local_csa` | `CERTIFICATION_REQUIRED {channel, required}` | none | `apply_certification` then record | `tools/registry/market-channels.ts` lines 591–612 — source-verified |
| Missing annual record | sale with `certificationRecordsComplete` false | sale succeeds at 0% premium; `premiumWithheldReason`, `recordsIncompleteApplicationIds`, `enablingTool: log_certification_record`; `CERTIFICATION_PREMIUM_WITHHELD` notice | normal sale ledger; audit may suspend + fine | `log_certification_record` with corroborated evidence; re-sell | `certifications.ts#resolveCertificationSale` lines 1245–1310 — source-verified |
| Evidence-free record | `log_certification_record` without field/herd/kind/day/year | `VALIDATION_ERROR` with the needed evidence | none | resupply field/herd + kind + date matching a completed work order | `tools/registry/certification.ts` lines 281–325 — source-verified |
| Uncorroborated / future record | no completed work order / procedure on that date, or a future date | `VALIDATION_ERROR` ("completed work on or before the declared day") | none | perform/complete the field or herd work at the stated date first | `certifications.ts#certificationEvidenceCorroborated` — source-verified |
| Caller-forged premium | caller sends price/premium keys | sale ignores/echoes them in `ignoredArgs`; premium comes from `resolveCertificationSale` | normal ledger | none possible | `market-channels.ts` lines 1335–1355; `IGNORED_SALE_PRICE_ARGS` — source-verified |
| Audit caught fraud | seeded draw on incomplete records | `suspendCertification` (365 d) + `certification_fraud` violation + 50,000c fine; `suspendedApplicationIds` | application suspended; violation; ledger `fines`/`cash`/`accounts_payable` | `reinstate_certification` (fee 800 × acres), then file records | `certifications.ts#auditCertificationsNight`; `#settleCertificationFraudFines` — source-verified |
| Suspension expiry | 365 days pass | derived status returns to `certified` | application status label remains `suspended` but status derives from clock | none required | `certifications.ts#certificationStatus` — source-verified |
| Reinstatement | `reinstate_certification` on a suspended app | `OK` with `status`, `feeCents`; fee = 800 × acres | suspension cleared, status restored; **`records` dropped** | refile evidence; **LC-01** | `certifications.ts#reinstateCertification`; `tools/registry/compliance.ts:1157` — source-verified |
| Duplicate audit | same application-year | persisted `fired|skipped` marker; no re-roll | — | — | `certifications.ts#certificationAuditDecision` — source-verified |
| Duplicate payment | repeat sale chunks | cumulative `cert_premium_units` ledger caps the annual premium; inventory depletes | funds ledger | — | `certifications.ts#CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` — source-verified |
| Rollback on failed sale | settlement refusal / labour shortfall / thrown sale | returns `preAuditState`; no cap consumed, no audit persisted | none | fix the cause and retry | `market-channels.ts` lines 1346, 1372, 1500 — source-verified |

## Recovery without minting cash

- Every rejection returns the input state unchanged; no premium or fee is posted on failure.
- The only money the engine posts against a fraud finding is a debit (`fines`), never a credit to the farmer.
- Recovery costs are explicit: `reinstate_certification` charges 800 × acres (the same as the initial fee), and the agent can instead wait 365 days for the suspension to lapse.
- The `certificationAuditDecision` marker makes the audit outcome idempotent; a sale cannot re-roll a missed draw.

## Issues

- **LC-01 (High)** reinstatement drops persisted records.
- **LC-02 (Medium)** suspended-claim next tool is wrong.
- **LC-03 (Medium)** audit can fire before the annual record is due.
- **CER-12 (Low)** bare boolean outlet flag accepts `local_csa` on any outlet.
- **LC-04 (Low)** withheld-premium notice enabling tool is `apply_certification`.
