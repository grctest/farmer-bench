# Stage 5 - Payment and cap

**Verdict: Partially functional.**

One state-derived amount posts as other income (via a receivable) and the pool cannot be
exceeded or replenished by a caller. The shared recovery cap, however, is keyed by a
caller-chosen `fieldId`, so filing the same event once with a field and once without
creates two independent cap buckets.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | `claim_disaster_aid` | `disaster-aid.ts:82-324` | source-verified |
| Executed | payment = min(requested, pool, remaining recovery) | `disaster-aid.ts:482-506` | source-verified |
| Executed | pool decremented and persisted | `disaster-aid.ts:273-286`; `disasterAidPoolRemaining` `:224-232` | source-verified |
| Executed | recovery key includes caller `fieldId` | `disaster-aid.ts:156-162`, `:457-461` | source-verified |
| Executed | prior recovery reads that key plus insurance | `disaster-aid.ts:193-211` | source-verified |
| Effective | cap = acres × max rate | `disaster-aid.ts:29-32`, `:213-215` | source-verified |
| Settled | receivable then cash once | `disaster-aid.ts:249-265`; `transfers-night.ts:224-287` | source-verified |
| Observable | `CLAIM_DENIED` when cap exhausted | `disaster-aid.ts:194-208` | source-verified |

## Trace

- **Public tool**: `claim_disaster_aid`.
- **Handler**: `fieldId` optional (`disaster-aid.ts:103-110`); `evaluateDisasterAid`
  receives `fieldId: fieldId.length === 0 ? undefined : fieldId` (`:166`).
- **Engine mutation**: recovery bucket written under
  `disasterRecoveryKey(eventId, fieldId, year)` (`disaster-aid.ts:278-285`).
- **Scheduler/Night**: `grantReceiptsNight`.
- **Persisted state**: `programsState.funds['feed_disaster']` and
  `programsState.funds['disaster_recovery:<event>:<field|farm>:<year>']`.
- **Observation**: `recoveryKey`, `priorRecoveryCents`, `recoveryCapCents` in the
  response (`disaster-aid.ts:313-315`).
- **Ledger/NAV**: `receivables`/`gov_payments` then `cash`/`receivables`.

## Notes

The feed and grazing pools are separate (`3,000,000` vs `1,500,000` cents,
`disaster-aid.ts:35-40`) and the recovery key is *not* kind-scoped, so feed + grazing on
the same event/field/year share one cap - the intended anti-double-recovery. The gap is
only that the same event can be keyed under different `fieldId` values.
