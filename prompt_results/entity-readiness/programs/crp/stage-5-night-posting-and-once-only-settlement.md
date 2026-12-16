# Stage 5: Night posting and once-only settlement

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Night-only; no public settlement action | `transfers-night.ts:349` |
| Reachable | `crpRentalNight` is in the Night transfers group | `finance-night.md#Transfers and compliance` |
| Executed | Runs on `crpPaymentDay()` (275) or legacy `CRP_PAYMENT_DAY` (200) | `transfers-night.ts:328-360` |
| Effective | Breach path withholds, fines 25,000c or claws back the lease, and unenrolls | `transfers-night.ts:379-418` |
| Observable | `CRP_BREACH` notice; ledger entries | `transfers-night.ts:406-415` |
| Settled | One annual marker; per-parcel ledger once keys | `transfers-night.ts:358`, `:442` |
| Repeatable | Second year gets a new marker; second pass in the same year is a no-op | `crpPaidForYear` (`programs.ts:253-258`) |

## Trace and notes

- Two accepted payment days exist (275 and legacy 200); only one can pay because the year marker is set by the first pass (`transfers-night.ts:359-360`).
- A cash-poor farm still carries the breach fine through `payOrAccrue` (`transfers-night.ts:386-393`), matching the ledger's full-liability rule.
- Rental is withheld and the parcel unenrolled on a planted-cover breach; the fine posts once per parcel-year.

Findings: none.
