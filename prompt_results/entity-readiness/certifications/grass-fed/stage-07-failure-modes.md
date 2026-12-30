# Stage 7 — Failure modes and recovery

## Verdict

**Partially functional** (source-verified; runtime not re-probed). Rejections are specific, non-destructive and non-minting, but reinstatement deletes the persisted record array (CER-13), duplicate evidence is counted twice (CER-26), and a lapsed suspension still shows a phantom reinstatement deadline (CER-19).

## Scope

Enumerate ineligibility, a missed deadline, a lapsed record, an ineligible crop/outlet, a caller-forged premium, and duplicate enrolment or payment; verify each is specific, non-destructive and recoverable without minting cash.

## Failure matrix

| Failure | Code / outcome | State effect | Next tool | Recoverable without mint? | Class |
|---|---|---|---|---|---|
| Unknown certification id | `UNKNOWN_CERTIFICATION` | none (unchanged state) | `get_certifications` | yes | source-verified |
| No grazing/forage practice | `FIELD_PRACTICE_INELIGIBLE` + reason | none | buy a `range` herd or plant forage / `manage_pasture` | yes | source-verified |
| Invalid acres (≤0 or > total field acres) | `VALIDATION_ERROR` + `{acres, totalAcres}` | none | `apply_certification` with valid acres | yes | source-verified |
| Duplicate enrolment | `ALREADY_ENROLLED` + existing application id | none; no fee | `get_certifications` | yes | source-verified |
| Unreachable multi-year program | `CONFIRM_REQUIRED` (feeCents quoted) | none unless `confirm: true` | re-call with `confirm: true` | yes | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` + `enablingTool: 'borrow_operating_line'` + required cents | none | `borrow_operating_line` | yes | source-verified |
| Missing / bogus record evidence | `VALIDATION_ERROR` (reason names the missing field/herd/kind or failed corroboration) | none; `recordCount` unchanged | complete a field work order or herd procedure, then `log_certification_record` | yes | source-verified |
| Unknown application id on record | `UNKNOWN_CERTIFICATION` | none | `get_certifications` | yes | source-verified |
| Lapsed record at sale | premium withheld (0%); `CERTIFICATION_PREMIUM_WITHHELD` notice; sale proceeds at base price | no status change unless audit caught | `log_certification_record` (named in sale response) | yes (premium not paid, no cash minted) | source-verified |
| Seeded audit catches incomplete records | suspension (`status='suspended'`, 365 days), `certification_fraud` violation, 50,000 c fine | premium removed; cash payable; status suspended; NAV certification bucket −fee | `reinstate_certification` (fee) or `log_certification_record` | yes, but reinstatement drops records (CER-13) | source-verified |
| Audit draw misses | no suspension; skip markers persisted | premium still withheld while records incomplete | `log_certification_record` | yes | source-verified |
| Ineligible crop (`corn`, `oats`, …) | `#certificationCoversCrop` false → `premiumPct 0` | none | crop is not eligible by design | n/a | source-verified |
| Ineligible milk outlet | `processorOutlet: false` → `premiumPct 0` (no premium) | sale still settles at base | sell through processor (`outlet` omitted) | yes — but `outlet` is not admitted by the public schema (CER-27), so the gate is unreachable via the dispatcher | source-verified |
| Caller-forged premium / price | `sell_product` rejects `PRODUCT_PRICE_ARGS` with `INVALID_SALE`; schema filters price keys; no premium arg exists | none | — | caller cannot mint | source-verified |
| Duplicate sale payment | inventory/qty is consumed by the sale; per-application-year audit outcome is persisted; dispatcher idempotency hashes `(tool,args,phase,round)` | no second payout | — | no mint | source-verified |
| Duplicate audit fine | audit outcome marker + `violations.inspected` flag; `settleCertificationFraudFines` marks caught violations inspected | single fine per caught app | — | no mint | source-verified |
| Duplicate enrolment fee on retry | `ALREADY_ENROLLED` short-circuits before the ledger | none | — | no mint | source-verified |
| Duplicate record evidence | accepted twice; `recordCount` and completeness count both entries | record count inflated | none needed for grass_fed (annual 1) | no cash effect | source-verified (CER-26) |

## Recovery trace

| Step | Detail | Class |
|---|---|---|
| Detection | `get_certifications` (`recordsComplete`, `status`), `grassFedCertification` card, sale response `premiumWithheldReason` + `enablingTool`, `CERTIFICATION_PREMIUM_WITHHELD` notice, `certification_reinstatement` deadline | source-verified |
| Evidence repair | `log_certification_record` with a corroborated `herdId` (routine procedure on the same day) or `fieldId` (completed work order with matching `dueDay`/`dueYearIndex`) | source-verified |
| Status repair | `reinstate_certification` (order 77.5, domain `compliance`, phase `M/A/E`), fee = `1200 × acres`, requires `status === 'suspended'` | source-verified |
| Suspension lapse | `#certificationStatus` is clock-derived: after `suspendedUntil*` the application reports `certified` without a tool call | source-verified |
| Post-recovery risk | `#reinstateCertification` rebuilds the application without the `records` array (CER-13); `#certificationRecordsComplete` is immediately false and prior evidence is gone | source-verified |

## Rejection-code specificity

- `apply_certification` uses distinct codes for each gate (`UNKNOWN_CERTIFICATION`, `ALREADY_ENROLLED`, `VALIDATION_ERROR`, `CONFIRM_REQUIRED`, `FIELD_PRACTICE_INELIGIBLE`, `INSUFFICIENT_FUNDS`) and includes the reason, the amount and/or the enabling tool.
- `log_certification_record` returns `VALIDATION_ERROR` with a reason naming the missing field/herd/kind or failed corroboration; it never bumps `recordCount` on rejection.
- `reinstate_certification` returns `NOT_FOUND`, `UNKNOWN_CERTIFICATION`, `VALIDATION_ERROR` ("application is not suspended" plus the actual status), or `INSUFFICIENT_FUNDS` with the enabling tool.

## Defects in this stage

- **CER-13 (Medium):** `#reinstateCertification` reconstructs the application without copying `records` and sets `lastAuditPassed: true`. Recovery after a suspension therefore erases filed evidence and flips the audit flag while the completeness rule can only be false again.
- **CER-26 (Low):** `#recordCertificationPractice` appends any corroborated record without deduplicating identical `(herd/field, day, yearIndex, kind)` evidence; `#certificationRecordsComplete` counts duplicates, so a two-record program could be satisfied by re-filing one work order.
- **CER-19 (Low, carried from stage 6):** after a natural suspension lapse the persisted `suspendedUntil*` fields remain and the deadline wall still advertises a reinstatement date in the next crop year.
- **CER-27 (Medium, carried from stage 4):** the ineligible milk-outlet gate (`outlet`) is not admitted by the `sell_product` schema; `channel` is not used for milk, so the only reachable milk path is the processor.
