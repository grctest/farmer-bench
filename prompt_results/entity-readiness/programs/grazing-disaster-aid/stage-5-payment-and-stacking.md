# Stage 5 - Payment and stacking

**Verdict: Partially functional.**

The grazing amount is state-derived and paid from the grazing pool, and feed + grazing on
the same key share one recovery cap. Two gaps remain: the cap key is caller-chosen, and a
crop-insurance indemnity is settled without reducing for aid already paid, so total
recovery can exceed the cap when insurance settles later.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | `claim_disaster_aid` | `disaster-aid.ts:82-324` | source-verified |
| Executed | payment = min(requested, pool, remaining recovery) | `disaster-aid.ts:482-506` | source-verified |
| Executed | recovery cap = acres × max rate | `disaster-aid.ts:29-32`, `:213-215` | source-verified |
| Executed | prior recovery = aid key + settled insurance | `disaster-aid.ts:165-211` | source-verified |
| Executed | recovery key includes caller `fieldId` | `disaster-aid.ts:156-162`, `:457-461` | source-verified |
| Effective | insurance settlement has no disaster-aid offset | `src/farmbench/engine/finance/insurance-night.ts` (grep: no `disaster` reference) | source-verified |
| Settled | receivable -> cash once | `disaster-aid.ts:249-265`; `transfers-night.ts:224-287` | source-verified |
| Observable | `CLAIM_DENIED` at cap | `disaster-aid.ts:194-208` | source-verified |

## Trace

- **Public tool**: `claim_disaster_aid`.
- **Handler**: passes `fieldId` (optional) and filing-derived acres
  (`disaster-aid.ts:135-171`).
- **Engine mutation**: writes recovery bucket and pool, schedules grant
  (`disaster-aid.ts:270-300`).
- **Scheduler/Night**: `grantReceiptsNight`; insurance settles separately in
  `insuranceSettlementNight` on day 365.
- **Persisted state**: `programsState.funds`, `scheduled`.
- **Observation**: `recoveryKey`, `priorRecoveryCents`, `recoveryCapCents`.
- **Ledger/NAV**: receivable/gov_payments then cash/receivables.

## Notes

The recovery key is not kind-scoped, so a feed claim and a grazing claim on the same
event/field/year share the cap - good. But `insuredRecoveryCentsForEvent` only sees
policies already `settledYear === yearIndex` (`disaster-aid.ts:171-190`); insurance paid
after the aid claim is never netted, so the combined recovery can exceed `acres × 12,000`.
