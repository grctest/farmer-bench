# Stage 5 - Payment and stacking (`grazing_disaster`)

Whether one state-derived amount posts from the grazing pool and whether feed
aid or insurance can double-recover the same loss. Evidence setup: seed 42,
ruleset `standard`, opening scenario "standard diversified farm", horizon
365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Requested payment | `acres x 6,000c` (grazing rate) | `disaster-aid.ts:500-502` | source-verified |
| Bounds | `min(requested, poolRemaining, remainingRecovery)` | `disaster-aid.ts:503-507` | source-verified |
| Pool | `funds['grazing_disaster']`, initial 1,500,000c | `disaster-aid.ts:230-238`; `registry/disaster-aid.ts:163-165` | source-verified |
| Pool write | stored back after the claim | `registry/disaster-aid.ts:290-299` | source-verified |
| Recovery key | `disaster_recovery:<event>:<field|farm>:<year>` - shared by feed and grazing | `disaster-aid.ts:161-168` | source-verified |
| Recovery cap | `acres x 12,000` (max kind rate) | `disaster-aid.ts:219-221` | source-verified |
| Prior recovery | aid for the bucket + **settled** insurance for event and field | `disaster-aid.ts:170-217` | source-verified |
| Feed + grazing stacking | same recovery key, so combined aid is capped | `disaster-aid.ts:475-499` | source-verified |
| Insurance offset timing | only settled policies count | `disaster-aid.ts:178-196` | source-verified |
| Cap-exceeded rejection | `CLAIM_DENIED` | `registry/disaster-aid.ts:205-219` | source-verified |
| Income and NAV | `gov_payments` credit at claim; receivable at par until receipt | `registry/disaster-aid.ts:264-280`; `scoring.ts:845`, `:992` | source-verified |

## Trace

The payment is engine-derived from filing acres, the grazing rate, the grazing pool and the shared recovery cap. The pool is grazing-specific and caller-unmodifiable.

Stacking with feed aid is bounded by the shared event/field/year recovery key and the 12,000c max rate: if feed aid already paid the cap for the bucket, grazing is denied. But the cap only subtracts insurance that has **already settled**; a grazing claim made before a crop-insurance indemnity settles does not reserve room for it, so both can pay for the same loss (GD-02). The `farm`-versus-field bucket split further fragments the cap (shared with the feed audit's FD-03).

Technical support: yes (receivable, scheduled receipt, pool). Economics: the grazing rate is half the feed rate and the pool is smaller; the entity is bounded but its real payoff is not established. Not runtime-probed.

## Gate classification

- **Executed: pass** - pool, cap and payment mutate real state.
- **Effective: partial** - shared cap works for already-paid aid, not future insurance.
- **Settled and durable: pass** - receivable to cash once.
- **Repeatable: pass with note** - one payment per event/field/year.
