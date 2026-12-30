# 8. Cancellation, penalties and failure modes

**Stage verdict: PARTIAL (source-verified) — failures are defined and non-destructive, but reinstatement loses filed records and re-suspension semantics are inconsistent.**

There is no explicit "cancel/lapse" tool: a suspension lapses by clock (`certificationStatus` stops returning `suspended` after `suspendedUntil`), and `reinstate_certification` is the immediate recovery path for a published fee. A failed path cannot mint a premium (the sale pays 0 and the draw can suspend), and the reinstatement tool refuses a non-suspended claim. However `reinstateCertification` drops the records array (CA-02) and a reinstated incomplete claim can be re-suspended at sale without a new draw (CA-06).

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Suspension lapse | Clock-derived: `certificationStatus` returns `certified` once `clock >= suspendedUntil`; no explicit expiry tool | `certifications.ts#certificationStatus` | source-verified |
| Reinstatement | `reinstate_certification` requires derived status `suspended`, computes `fee_cents_per_acre × acres`, checks cash, posts `marketing`/`cash` ledger, clears suspension dates, re-derives status | `registry/compliance.ts` (order 77.5); `certifications.ts#reinstateCertification` | source-verified |
| Records loss | `restored` omits `records`; `recordCount` survives | `certifications.ts:1084-1100` | source-verified → CA-02 |
| Recovery with incomplete records | `certificationAuditDecision` sees the persisted `:fired` marker → next incomplete sale re-suspends; Night skips because the base marker exists | `certifications.ts:697-733, 866-890, 1240-1270` | source-verified → CA-06 |
| Failed audit penalty | Suspension (365 days), `certification_fraud` violation, 50,000¢ fine; inspection lottery cannot re-fine (marked inspected) | `certifications.ts#settleCertificationFraudFines`; `finance/compliance-night.ts` | source-verified |
| Failed path cannot mint premium | Incomplete → `premiumPct = 0`; fraud caught → `basePaidPct = 0`; nothing is paid on the failed claim | `certifications.ts#resolveCertificationSale` | source-verified |
| Clear suspension without cause | `reinstate_certification` rejects non-suspended with `VALIDATION_ERROR`; `NOT_FOUND` for unknown application; cash check before the ledger; no free path | `registry/compliance.ts`; `certifications.ts#reinstateCertification` | source-verified |
| Charge with no certificate | `apply_certification` validates, checks funds, posts the fee and returns the application in one state transition; a rejection returns unchanged state | `registry/certification.ts#apply_certification` | source-verified |
| Stale reinstatement deadline | `namedDeadlines` keeps showing a lapsed suspension's deadline and can use the wrong year | `observe-alerts.ts:975-990` | source-verified → CA-09 |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | `reinstate_certification` provider-visible |
| Reachable | PASS | source-verified | Needs a suspended application and cash |
| Executed | PASS (source-read) | source-verified | Suspension, reinstatement, fine posted |
| Effective | PARTIAL | source-verified | Recovery restores status but erases records (CA-02) |
| Observable | PARTIAL | source-verified | Reinstatement deadline can be stale (CA-09) |
| Settled/durable | PARTIAL | source-verified | Fee posts once; records not durable across reinstatement |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe |
