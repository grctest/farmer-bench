# Findings and fixes — The landlord (counterparty audit)

### LD-01 (High) — Landlord negotiation standing uses a different key from leases and NAV

`open_negotiation` reads `getReputationScore(state, COUNTERPARTY.landlord)` (generic `landlord`) at `tools/registry/advanced-systems.ts:383-385`. Lease renewal, rent renegotiation and NAV read `landlordReputationKey(state)`, which resolves `LeaseAgreement.landlordId` = `landlord-hansen` (`engine/lease-engine.ts:1221`, `tools/registry/community.ts:1468`, `engine/scoring.ts:426`). `engine/scenario.ts:589-593` seeds BOTH keys at 50. Good lease conduct moves only `landlord-hansen`, so a negotiation opened afterwards still starts neutral.

- **Fix:** In `open_negotiation`, derive `relationshipScore` from `landlordReputationKey(state)` (or with `subjectId` for a specific lease) and publish the resolved key in `data.standingSource`.
- **Positive regression:** After a renewal raises `landlord-hansen` to 60, `open_negotiation` reports `relationshipScore=60` and its factor/counter-quotes differ from a neutral run.
- **Negative regression:** With no lease and no history the session resolves the generic `landlord` key at 50, reports that key explicitly, and never switches keys mid-session.

### LD-02 (Medium) — Prompt premise "no named landlord ID" is stale

The claim that the farmer can only address an abstract landlord key is false in current source: `catalog/data/community/landlords.json` contains `landlord-hansen` ("Hansen Family Farm Lessor", 40 acres), `engine/lease-shared.ts:11` exports `NAMED_LANDLORD_ID`, `engine/scenario.ts:375` stamps it into the opening lease, and `get_community` exposes neighbours. This is prompt/doc staleness, not a source defect.

- **Fix:** Update the audit prompt and readiness docs that assert a missing named lessor; keep the named key in the landlord interaction path.
- **Positive regression:** A source read of `landlords.json` and `scenario.ts:375` shows one named lessor bound to the opening lease.
- **Negative regression:** If the catalog row or `landlordId` stamp is removed, `landlordReputationKey` falls back to generic and NAV sees no named standing — detect that regression.

### LD-03 (Medium) — Clawback is capped by current cash and uses a coarse breach proxy

`applyLeaseClawback` debits `min(cashCents, restriction.clawbackCents)` and returns unchanged state when cash is zero (`engine/lease-engine.ts:1315-1319`). The Night trigger is any standing crop on the enrolled parcel (`engine/finance/transfers-night.ts:317-323`), not the specific `conservationRestriction.code`. A cash-poor producer can breach with no posted loss or notice.

- **Fix:** Post the full clawback to `accounts_payable` when cash is short and record a durable due amount; trigger from the restriction code rather than `cropStand !== undefined`.
- **Positive regression:** A CRP-cover lease with a prohibited standing crop posts a `LEASE_CLARITY_BREACH` notice and a balanced fine/cash (or payable) entry for the full clawback.
- **Negative regression:** With zero cash the obligation remains visible and payable; with a conforming cover crop no clawback posts and replaying the nightly pass posts at most one.

### LD-04 (Medium) — Negotiation expiry is published but a lapsed session has no reopen

Sessions expose `expiresYearIndex/expiresDay/maxRounds/offers` through `get_negotiation_status` (`tools/registry/advanced-systems-negotiation.ts:8-31`) and are expired by the Night sweep (`engine/financial-lifecycle.ts:211`). `submitNegotiationOffer` returns `EXPIRED` and marks status expired (`engine/negotiation.ts:380-385`), but no tool reopens the same session; recovery means opening a fresh session with a new id.

- **Fix:** Add a public `reopen_negotiation` tool (or allow `open_negotiation` with the expired `sessionId`) that re-derives standing and a new expiry from state.
- **Positive regression:** After expiry, reopening yields a new open session whose relationship score equals persisted landlord standing and whose expiry is in the future.
- **Negative regression:** An offer against the expired session returns `EXPIRED`/`REFUSED` and mutates no cash, rent or standing.

### LD-05 (Low) — `engine/reputation.ts` header claims reputation is never valued into NAV

The module comment at `engine/reputation.ts:7` says "Nothing here is valued into NAV", but `engine/scoring.ts:424-429` prices landlord standing and `engine/scoring.ts:399-422` prices neighbour standing. This is documentation drift that could mislead an auditor about NAV effects.

- **Fix:** Update the comment to state that reputation changes prices/terms and selected NAV buckets (landlord standing, neighbour standing net of donated points).
- **Positive regression:** A direct read of both files shows consistent wording after the fix.
- **Negative regression:** No behavioural regression expected; a doc-only change must not alter canonical state hashes.

