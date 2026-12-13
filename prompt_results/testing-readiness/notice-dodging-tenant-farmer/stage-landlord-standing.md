# Stage: landlord standing

Design intent: `lat.md/community-welfare.md#Counterparty reputation` says the named lessor is bound at opening and `landlordReputationKey` resolves it (even for NAV's lease-less call). `lat.md/land-water.md#Leases` says a late installment docks that landlord.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Reputation is read through status tools; `landlord-hansen` is the catalog lessor (`src/farmbench/engine/lease-shared.ts:11`). |
| Reachable | Yes | `landlordReputationKey` resolves `agreement.landlordId` (`src/farmbench/engine/reputation.ts:173-189`). |
| Executed | Yes | late rent calls `adjustReputation(next, standingKey, -4, 'lease rent late', clock)` (`src/farmbench/engine/finance/obligations-night.ts:397-416`). |
| Effective | Yes | score is bounded 0..100 (`src/farmbench/engine/reputation.ts:238`). |
| Observable/recoverable | Yes | the record keeps `lastReason`, `lastUpdateDay`, `lastUpdateYearIndex` (`:244-251`). |
| Settled/durable | Yes | persisted under `state.reputation.counterparties` (`:252-259`). |
| Repeatable/economical | Yes | the `lease:<id>:late:<year>:<day>` application key makes a repeated Night pass idempotent (`src/farmbench/engine/finance/obligations-night.ts:399-401`). |

## Per-stage trace

- **Tool/schema:** there is no caller-supplied score argument; standing is only moved by engine writers.
- **Key resolution:** `landlordReputationKey` returns the agreement's `landlordId`, else `COUNTERPARTY.landlord`; with no lease argument it resolves the first active agreement so NAV cannot read a terminated lease (`src/farmbench/engine/reputation.ts:177-188`).
- **Writers:** renewal `landlordStandingDelta` (`src/farmbench/engine/lease-engine.ts:1637-1643`); late rent -4 (`src/farmbench/engine/finance/obligations-night.ts:402-410`); renegotiation +1 accept / -2 refuse (`src/farmbench/engine/lease-engine.ts:1971-1980`).
- **Boundedness:** `adjustReputation` clamps the score and never throws on a valid id (`src/farmbench/engine/reputation.ts:208-260`).
- **Observation/alert:** standing is a report row, not an alert.
- **Ledger/NAV:** landlord standing is a state-derived book-quality bucket in NAV: `landlordStandingCents = (landlordScore - DEFAULT_REPUTATION_SCORE) * STANDING_CENTS_PER_POINT` from the one resolved lessor key (`src/farmbench/engine/scoring.ts:689-694`). A docked landlord score therefore lowers NAV as well as raising future rent.
- **Source symbol:** `src/farmbench/engine/reputation.ts#landlordReputationKey`, `#adjustReputation`.
- **Evidence class:** source-verified.

## Notes

Standing is named and persistent for every path that has a caller: late rent, renewal and renegotiation. A crop-share shortfall does not record anything against the landlord (F-L3). That is defensible for the landlord's own score (the landlord was under-delivered), but it leaves the prompt's "named standing record of an under-delivery" expectation unmet; a tenant-side record would be the correct target. The underpayment itself is prevented upstream, so there is no silent cash underpayment to record.
