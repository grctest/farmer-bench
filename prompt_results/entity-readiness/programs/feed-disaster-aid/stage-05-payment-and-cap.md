# Stage 5 - Payment and cap (`feed_disaster`)

Whether one state-derived amount posts as other income and the published pool
cannot be exceeded or replenished by a caller. Evidence setup: seed 42,
ruleset `standard`, opening scenario "standard diversified farm", horizon
365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Requested payment | `acres x 12,000c` | `disaster-aid.ts:500-502` | source-verified |
| Pool cap | `min(requested, poolRemaining, remainingRecovery)` | `disaster-aid.ts:503-507` | source-verified |
| Pool read | `funds['feed_disaster']` or the published pool | `disaster-aid.ts#disasterAidPoolRemaining` (`:230-238`); `registry/disaster-aid.ts:163-165` | source-verified |
| Pool write | `funds['feed_disaster'] = decision.poolRemainingCents` | `registry/disaster-aid.ts:290-299` | source-verified |
| Caller pool override | no argument is read as the pool | `registry/disaster-aid.ts:94-120` | source-verified |
| Recovery key | `disaster_recovery:<event>:<field|farm>:<year>` | `disaster-aid.ts:161-168` | source-verified |
| Recovery cap | `acres x 12,000` (max kind rate) | `disaster-aid.ts:219-221` | source-verified |
| Prior recovery | aid paid for the bucket plus settled insurance for the event and field | `disaster-aid.ts:170-217` | source-verified |
| Cap-exceeded rejection | `RECOVERY_CAP_EXCEEDED` -> `CLAIM_DENIED` | `disaster-aid.ts:487-499`; `registry/disaster-aid.ts:205-219` | source-verified |
| Funds-exhausted rejection | `FUNDS_EXHAUSTED` | `disaster-aid.ts:508-519`; `registry/disaster-aid.ts:227-228` | source-verified |
| Income posting | `gov_payments` credit (receivable at claim) | `registry/disaster-aid.ts:264-280` | source-verified |
| NAV | receivable counted at par until cash receipt | `scoring.ts:845`, `:992` | source-verified |

## Trace

The payment is engine-derived: acres (from the filing, clamped to field and farm), the kind rate and the remaining pool and recovery. The caller cannot set the rate, the pool or the prior recovery.

The pool is stored in `funds['feed_disaster']` and only the claim tool writes it; it persists for the run (it is not replenished at the year boundary), so the published 3,000,000c cannot be refreshed by a caller.

The recovery cap is keyed by the field bucket, including a `farm` bucket when `fieldId` is omitted. A claim with no field and a later claim naming a field are different buckets with different prior-recovery sums, so the per-event cap can be consumed more than once for the same acres (FD-03, Medium). Insurance recovery is offset only within the matching bucket.

Technical support and economics: the payment mechanism is technically supported (receivable -> cash); the rate is provisional and the pool bounds total aid, so economics are bounded but not established. Not runtime-probed.

## Gate classification

- **Executed: pass** - pool, cap and payment all mutate real state.
- **Effective: partial** - cap bucket can be bypassed; rate provisional.
- **Settled and durable: pass** - receivable to cash once.
- **Repeatable: pass with note** - one payment per event/field/year; pool depletes for the run.
