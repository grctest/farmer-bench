# Stages 7 and 8 — Conservation restrictions/clawbacks; performance, coaching, autonomy

## Verdict
- Stage 7: **Partially functional**.
- Stage 8: **Partially functional**.

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7 | conservation restrictions | lease terms + field operations | lease-engine / land engine | restricts operations | tick | lease agreement | restriction readout | clawback | `lease-engine.ts` (lease terms) | source-verified (symbol) |
| 7 | notice deadline | `LEASE_NOTICE_DAY = 185`, `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay` | lease-shared | next term notice | calendar | term end | missed-notice recurrence | rent | `lease-shared.ts:14-30` | source-verified |
| 8 | offer status | negotiation state rounds/expiry | negotiation | rounds remaining | clock | offer | status readout | rent | `negotiation.ts` | source-verified (symbol) |
| 8 | landlord autonomy | accept/counter/refuse from reservation spread | negotiation | response | round | offer | outcome | rent | `profiles.json:42`; `negotiation.ts` | source-verified (profile) |

## Trace
Notice and renewal dates are published constants: the last day to give termination notice is day 185,
and a missed notice recurs at `termEndDay + 185` (`lease-shared.ts:14-30`). Landlord behaviour is
not a rubber stamp: the reservation spread (8%) bounds acceptable outcomes and hostile standing can
refuse renewal (`lease-engine.ts:698-709`).

## Limits
- I did not trace a concrete conservation-restriction clawback ledger path end to end; the lease
  terms and land engine carry restrictions, but the clawback posting was not read. Partial.
- Performance/coaching is really standing plus negotiation terms; there is no separate landlord
  performance score. Recovery is through `respond`/renewal/rent payment. Partial.
