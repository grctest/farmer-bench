# Findings and fixes — The landlord stakeholder (source-first re-audit)

Every finding below was re-derived by direct read of current source; all are **source-verified**. No finding from the prior report was resolved by the current source, so none is removed.

### LD-01 (High) — `open_negotiation` reads generic `landlord` standing, not the named lessor

`tools/registry/advanced-systems.ts:378-385` resolves `isLandlord` and then sets `relationshipScore = getReputationScore(state, COUNTERPARTY.landlord)` (generic key). Lease renewal, rent renegotiation and NAV instead use `landlordReputationKey` (`engine/reputation.ts:167-180`, `tools/registry/community.ts:1468`, `engine/scoring.ts:426`), which resolves `LeaseAgreement.landlordId = landlord-hansen` (`engine/scenario.ts:375`, `engine/lease-shared.ts:11`). `engine/scenario.ts:589-593` seeds both keys at 50. Good lease conduct therefore raises the named score but a newly opened negotiation still starts neutral. `standingSource` (`advanced-systems.ts:380-382,432`) is only the literal string `landlord_reputation`, not the resolved key.

- **Fix:** In `open_negotiation`, derive `relationshipScore` from `landlordReputationKey(state, subjectId)` and publish the resolved key in `data.standingSource`.
- **Positive regression:** After `landlord-hansen` reaches 60 via a renewal, `open_negotiation` reports `relationshipScore=60` and a shifted `relationshipFactor`/counter-quote.
- **Negative regression:** With no lease history the generic key resolves to 50, is named explicitly, and the session never switches keys mid-life.

### LD-02 (Medium) — Prompt premise "no named landlord ID" is stale

`catalog/data/community/landlords.json:4-8` contains `landlord-hansen` ("Hansen Family Farm Lessor", 40 acres); `engine/lease-shared.ts:3-11` exports `NAMED_LANDLORD_ID`; `engine/scenario.ts:375` stamps it into the opening lease; `catalog/community.ts:9-71` validates unique lessor ids. The abstract `COUNTERPARTY.landlord` (`engine/reputation.ts:29`) is a fallback, not the only addressable identity. This is prompt/documentation staleness, not a source defect.

- **Fix:** Update audit prompts/readiness docs that assert a missing named lessor; keep the named id in the landlord path.
- **Positive regression:** A direct read of `landlords.json` and `scenario.ts:375` shows one catalogued lessor bound to the opening lease.
- **Negative regression:** If the catalog row or `landlordId` stamp is removed, `landlordReputationKey` falls back to generic and NAV loses the named standing — detect that regression.

### LD-03 (Medium) — Clawback is cash-capped and coarsely triggered

`engine/lease-engine.ts:1311-1315` debits `min(max(0, cashCents), restriction.clawbackCents)` and returns unchanged state when cash is zero. The Night trigger (`engine/finance/transfers-night.ts:310-323`) is any standing crop on the enrolled parcel, not the persisted `conservationRestriction.code`. A cash-poor producer can breach with no posted loss, only a `LEASE_CLARITY_BREACH` notice when cash > 0 (`lease-engine.ts:1340-1353`).

- **Fix:** Post the full clawback to `accounts_payable` when cash is short with a durable due amount; trigger from `conservationRestriction.code` plus the actual field crop.
- **Positive regression:** A CRP lease with a prohibited standing crop posts a balanced fine/cash (or payable) entry for the full clawback and one notice.
- **Negative regression:** With zero cash an obligation remains visible and payable; a conforming cover crop posts nothing and a replay posts at most one entry.

### LD-04 (Medium) — Expiry is observable but a lapsed session has no reopen

`get_negotiation_status` (`advanced-systems.ts:137-162`) publishes `expiresYearIndex/expiresDay/maxRounds/offers` via `publicNegotiationSessions` (`advanced-systems-negotiation.ts:8-43`). The Night sweep (`engine/financial-lifecycle.ts:211`) calls `expireNegotiationSessions`; `submitNegotiationOffer` returns `EXPIRED` with `status: 'expired'` (`engine/negotiation.ts:380-385`). No tool reopens the same session; recovery means a fresh `open_negotiation` id.

- **Fix:** Add a public `reopen_negotiation` tool (or allow `open_negotiation` with an expired `sessionId`) that re-derives standing and a new expiry from state.
- **Positive regression:** After expiry, reopening yields an open session whose `relationshipScore` equals persisted named-lessor standing and whose expiry is in the future.
- **Negative regression:** An offer against the expired session returns `EXPIRED`/`REFUSED` and mutates no cash, rent or standing.

### LD-05 (Low) — `reputation.ts` header contradicts NAV pricing

`engine/reputation.ts:7` still says "Nothing here is valued into NAV; it only changes prices, terms and access", but `engine/scoring.ts:400-428` prices neighbour standing and `landlordReputationKey` standing via `STANDING_CENTS_PER_POINT` (`:259`). `tools/registry/community.ts:362` likewise says relationships "do not affect NAV".

- **Fix:** Update both descriptions to state that standing changes prices/terms and selected NAV buckets (landlord and neighbour standing net of donated points).
- **Positive regression:** Direct reads of the three files show consistent wording.
- **Negative regression:** Documentation-only change; canonical state hashes and behaviour unchanged.
