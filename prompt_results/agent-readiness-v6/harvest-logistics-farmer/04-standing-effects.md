# Stage 4 — Standing effects

**Persona:** harvest-operations coordinator · **Run record:** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks).

**Stage verdict: Partially functional.** `get_reputation` and `get_community` are live reads, and contractor standing is written by hire/settle/cancel and read back into capacity and rate. `manage_harvest action=crew` moves no standing at all, so the two crew paths give the same service different social feedback.

## Evidence matrix

| Gate | Status | Evidence class | Source symbols | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified + committed-artifact | `communityToolEntries` (`get_reputation` order 83, `get_community` order 84); `docs/reference/tools/community.json`, `community-2.json` | One registration each, phase `*`. |
| Reachable | Pass | source-verified | no `available` predicate | Always visible. |
| Executed | Pass | source-verified | handlers in `src/farmbench/tools/registry/community.ts` | Reads `reputationReport`, `communityReport`, `buyerStaffView`. |
| Effective | Partial | source-verified | `src/farmbench/engine/reputation.ts#adjustReputation`, `getCounterpartyReputation`; `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct`, `contractorAllocationFactor` | `hire_contractor` immediate/settled adds +2 contractor; cancellation/forfeiture subtracts 3. The standing scales available capacity 0.8–1.2×, which in turn moves the quoted rate. `bookCustomCrew` calls neither. |
| Observable / recoverable | Pass | source-verified | `get_reputation` (`counterpartyId: contractor`), `get_community` | Score, band, defaults, last update are readable; the contractor band appears in `get_contractor_market` as `contractorScore`. |
| Settled / durable | Pass | source-verified | `src/farmbench/engine/state/invariants-community.ts` | Reputation persists in community state and is invariant-checked; standing reload round-trip is pinned by `assertStandingReloadRoundTrip`. |
| Repeatable / economical | Partial | source-verified | `reputation.ts#clampScore` | Standing is bounded 0..100 and clamped; effects are real but only on the contractor path. |

## Complete trace

| Aspect | Trace |
| --- | --- |
| Public tool/action and exact schema | `get_reputation` (community, `*`): exported schema is the broad generated set including `counterparty_id`, `id`, `action`, `year_index`, `from_day`, `to_day`, `limit`, `cursor`, `zone_id` and many shared keys. `get_community` (community, `*`): `complaint_id`, `cursor`, `from_day`, `limit`, `to_day`, `year_index`, `zone_id`. `get_contractor_market` (machinery, `*`) publishes `contractorScore`. |
| Registration / availability predicate | `communityToolEntries`; no predicates. |
| Handler | `get_reputation` handler resolves `counterpartyId` (or `neighbour:<id>`) and returns the counterparty record; `get_community` returns `communityReport` + `buyerStaffView`. |
| Engine mutation | Reads only here. Mutations happen in `hire_contractor` (`adjustReputation(..., COUNTERPARTY.contractor, 2, 'contractor job honoured')`) and in `settleBookingForfeiture` (−3). |
| Scheduler / Night caller | Settlement path runs inside `runNightDomainPasses`; the standing write is part of `settleDueContractorBookings`/`settleBookingForfeiture`. |
| Persisted state and invariants | `community`/reputation seam; clamped 0..100; validated by `assertCommunityState` and the round-trip check. |
| Observation / alert | `get_reputation`, `get_community`, `get_contractor_market.contractorScore`; contractor notices for settled/forfeited bookings. |
| Ledger / NAV | Standing itself is not a NAV asset. It changes the contractor capacity factor (0.8–1.2), which changes the rate the ledger charges. It is not priced into `computeNav`. |
| Exact source symbols | `COUNTERPARTY.contractor`, `adjustReputation`, `getCounterpartyReputation`, `contractorAllocationFactor`, `reputationAdjustedContractorCapacityPct`, `communityReport`, `reputationReport`. |
| Evidence class | source-verified; schemas committed-artifact. |

## Advertised standing feedback with no live caller

No dead *advertised* standing hint was found: `get_reputation`'s description promises a contractor entry, and `hire_contractor` writes one. The live gap is the opposite: the `manage_harvest crew` path, which is the persona's own crew purchase, is invisible to standing. That is folded into **HLF-11** (two crew economies), not a separate finding.
