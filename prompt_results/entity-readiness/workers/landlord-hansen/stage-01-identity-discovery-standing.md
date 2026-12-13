# Stage 01 - Identity, discovery and standing (stages 1-3)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 1 - Identity and catalog

**Verdict: fully functional.**

- `src/farmbench/catalog/data/community/landlords.json:1-15` declares
  `landlord-hansen`, "Hansen Family Farm Lessor", 40 acres, loaded into the
  community catalog by `loadCommunityCatalog` (`catalog/community.ts:9-25`).
- `NAMED_LANDLORD_ID = 'landlord-hansen'` (`engine/lease-shared.ts:11`) is
  stamped into the opening lease's `landlordId` by `buildStartingState`
  (`engine/scenario.ts:576,808`), so the entity is persisted state, not a
  display name.
- The reputation key is the lessor id itself, resolved by
  `landlordReputationKey` (`engine/reputation.ts:173-190`); there is no
  distance/bearing/water flag because a lessor is not a neighbour.

## Stage 2 - Discovery and interaction

**Verdict: fully functional.**

- Discovery: `get_lease_status` (`registry/leases.ts:1912`) returns the
  agreement, installments, notice/renewal days and next rent due; deadlines are
  in `namedDeadlines` (`engine/observe-alerts.ts:704-720`).
- Interactions: `request_rent_renegotiation` (`registry/land-auctions.ts:683`),
  `decide_rent_renegotiation` (`:789`), `negotiate_lease`
  (`registry/community.ts:1663`), `settle_negotiated_lease`
  (`registry/leases.ts:550`), `give_lease_notice` (`:1979`),
  `terminate_lease` (`:2046`), `settle_crop_share` (`:1604`).
- `get_reputation('landlord')` resolves the named lessor through
  `landlordReputationKey` (`engine/reputation.ts:144-155,173-190`).

## Stage 3 - Standing and effect

**Verdict: partially functional.**

- Base machinery exists and is bounded: `DEFAULT_REPUTATION_SCORE`,
  `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier`,
  `adjustReputation` (`engine/reputation.ts:55,99-117,208-260`).
- Standing is consequential: `leaseRentMultiplier` / `leaseRenewalTerms`
  (`engine/lease-engine.ts:695-720,1626-1645`) price renewals and
  `renegotiateLeaseRent` (`:995-1080`) prices renegotiation from the landlord
  score; NAV prices it at 400 c/point (`engine/scoring.ts:437,691-695`).
- But the same agent decides the landlord's answer: `decideRentRenegotiationForState`
  is called only by the `decide_rent_renegotiation` tool
  (`registry/land-auctions.ts:826`), with no NPC/engine decision path, and an
  acceptance grants +1 standing (`engine/lease-engine.ts:1971-1985`). Repeated
  request/accept cycles therefore raise standing and, when the commodity cycle
  index is below 1, lower rent geometrically - LH-H1.
- Rent renegotiation input drift: the request persists the engine's
  `offer.requestedAnnualRentCents`, not the caller's `proposedRentCents`, with
  no `ignoredArgs` disclosure (`registry/land-auctions.ts:730-745`) - LH-L1.

## Evidence matrix

| Stage | Tool | Registration | Handler | Mutation | Persisted | Observation | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | `get_lease_status` | `registry/leases.ts:1912` | same | none | `leases.agreements[].landlordId` | lease row | source-verified |
| 2 | `request_rent_renegotiation`, `decide_rent_renegotiation`, `negotiate_lease` | `registry/land-auctions.ts:683,789`; `registry/community.ts:1663` | same | pending request | `landAuctions.renegotiations` | deadlines `observe-alerts.ts:704` | source-verified |
| 3 | `decide_rent_renegotiation` | `registry/land-auctions.ts:789` | `decideRentRenegotiationForState` | rent + standing | reputation graph, lease rent, parcel rent | `get_reputation` | source-verified |
