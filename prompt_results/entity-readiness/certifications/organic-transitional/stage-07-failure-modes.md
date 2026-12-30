# Stage 07 — Failure modes and recovery

**Verdict: Partially functional (source-verified).** Every rejection code is specific and non-destructive, recovery is possible in-season, and no path mints cash. The recovery path itself loses evidence (OT-02), and three sale outlets skip the gate entirely (OT-01).

## Failure-mode matrix

| Failure | Trigger | Code | State effect | Recoverable via | Evidence |
|---|---|---|---|---|---|
| Ineligible / unknown certification | `apply_certification` bad id | `UNKNOWN_CERTIFICATION` | none | `get_certifications` | source-verified |
| Unreachable transition | `organic` without `confirm:true` | `CONFIRM_REQUIRED` + `daysRemaining`, `feeCents` | none | re-send with `confirm:true` (still cannot pay in-run) | source-verified |
| No eligible crop acreage | no covered crop in `baseAcres`/fields | `FIELD_PRACTICE_INELIGIBLE` + `reason` | none | plant/record covered crop | source-verified |
| Acres invalid | ≤ 0 or > total field acres | `VALIDATION_ERROR` + `acres`,`totalAcres` | none | resend valid acres | source-verified |
| Insufficient cash | `cashCents < feeCents` | `INSUFFICIENT_FUNDS` + `enablingTool:'borrow_operating_line'`, `requiredCents` | none | `borrow_operating_line` | source-verified |
| Duplicate enrolment | same `certificationId` not expired | `ALREADY_ENROLLED` + `applicationId` | none | use existing app | source-verified |
| Missing record evidence | `log_certification_record` with no field/herd/kind | `VALIDATION_ERROR` | none | pass evidence | source-verified |
| Uncorroborated record | no completed work order / herd procedure at that day | `VALIDATION_ERROR` + reason | none | file on a real completed-work day | source-verified |
| Missing record at sale | `recordsComplete === false` | premium set to 0; `premiumWithheldReason`; `recordsIncompleteApplicationIds`; 35% seeded draw may suspend + 50,000¢ fine | claim keeps base sale; suspension only if draw fires | `log_certification_record`; `reinstate_certification` after suspension | source-verified |
| Missed annual records | new year: `certificationRecordsComplete` false for new year | premium withheld; nightly audit may suspend | as above | file 2 new-year records | source-verified |
| Ineligible crop / outlet | crop not in the 15-crop list (e.g. tomato) | no premium (0); no error | none | sell an eligible crop or use `organic` after 3 years | source-verified |
| Caller-forged premium | any caller price/premium argument | ignored (`ignoredArgs`; `settle_negotiated_sale` ignores `priceCents`; `negotiatedSalePriceWithinBand`) | none | — | source-verified |
| Duplicate payment / double-settle | second sale of the same lot | lot quantity consumed → `INVENTORY_SHORT` / `UNKNOWN_LOT`; `sell_forage` insufficient inventory | none | — | source-verified |
| Suspension | failed audit | `status='suspended'`, `suspendedUntil*`, `lastAuditPassed:false`, violation `certification_fraud` (inspected, fine 50,000¢) | cash −50,000¢ (or payable); premium 0 | `reinstate_certification` (fee = 1,500¢/acre) or wait 365 days | source-verified |
| Reinstatement when not suspended | `reinstate_certification` on certified app | `VALIDATION_ERROR` + status | none | — | source-verified |
| Reinstatement without cash | fee > cash | `INSUFFICIENT_FUNDS` + `enablingTool:'borrow_operating_line'` | none | borrow | source-verified |
| Unknown application | `log_certification_record` unknown id | `UNKNOWN_CERTIFICATION` | none | `get_certifications` | source-verified |

## Recovery path defect (OT-02)

`reinstateCertification` (called from `reinstate_certification`) rebuilds each application field-by-field and omits `records`:

```ts
const restored: CertificationApplicationState = {
  id, certificationId, status, startedAt, certifiedAt?, expiresAt?,
  acres, feeCents, recordCount, lastAuditYearIndex?, lastAuditPassed: true,
};
```

`certificationRecordsComplete` reads `application.records`, so after reinstatement all prior dated evidence is gone while `recordCount` still reports the old count. The agent must re-file; a historical year's evidence can no longer be validated from the application object unless the underlying work orders still exist and are re-submitted.

## Non-destructive check

Every tool failure branch returns the original state (`preAuditState` in spot/direct, early returns elsewhere). The only states that change on failure are the intended consequences (suspension and fine when an audit is caught). No path returns state with a changed ledger on a rejection.

## Issues

- **OT-02 (High)** reinstatement discards `records`.
- **OT-01 (High)** the co-op / neighbour / negotiated outlets never run the audit or premium gate, so a farm can sell covered crops there with incomplete records and no premium withheld; the claim remains "certified" so its first gated sale still sees the audit, but the missed outlet itself is a compliance gap.
- **OT-11 (Low)** `compile_audit_packet` (packet audit) suspends without posting the fraud fine; the suspended application is then skipped by later audit passes, so the fine is never charged in that path.
