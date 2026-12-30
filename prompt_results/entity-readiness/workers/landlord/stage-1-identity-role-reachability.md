# Stage 1 — Identity, role and reachability

## Scope

`COUNTERPARTY.landlord` as the reputation key; `get_reputation` exposure; the named lessor
`landlord-hansen` ("Hansen Family Farm Lessor", 40 acres); default lessor on `create_lease`;
resolution by `landlordReputationKey`; `counterpartyKind` classification; provider visibility and
reachability of the negotiation and rent tools.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed | `COUNTERPARTY.landlord = 'landlord'` (`engine/reputation.ts:27`); `landlord-hansen` row in `catalog/data/community/landlords.json` (id, name, 40 acres); one row only | source-verified | pass |
| Exposed | `get_reputation` (`tools/registry/community.ts:428`) accepts `counterpartyId`/`counterparty_id` and returns `{id, score, band, …}`; no-arg returns `reputationReport` | source-verified | pass |
| Exposed | `counterpartyKind` (`engine/negotiation.ts:33`) maps both `landlord` and `landlord-hansen` to `'landlord'` | source-verified | pass |
| Exposed | `loadCommunityCatalog` loads `landlords.json` and validates duplicate ids / non-empty names (`catalog/community.ts:12-67`) | source-verified | pass |
| Reachable | `create_lease` defaults `landlordId` to `namedLandlords[0].id ?? NAMED_LANDLORD_ID`; unknown id → `UNKNOWN_LANDLORD`; no availability predicate (`leases.ts:543-660`) | source-verified | pass |
| Reachable | `buildStartingState` stamps `landlordId: NAMED_LANDLORD_ID` on the opening lease and pre-seeds `landlord-hansen` in `createReputationState` (`scenario.ts:555,805`) | source-verified | pass |
| Reachable | `landlordReputationKey` resolves by lease id then active agreement (`reputation.ts:161`) | source-verified | pass |
| Reachable | `open_negotiation`/`make_negotiation_offer`/`get_negotiation_status`/`withdraw_negotiation`/`settle_negotiated_sale`/`reopen_negotiation` and `request_rent_renegotiation`/`decide_rent_renegotiation` are registered, admitted, phase-open, and have no state gate | source-verified | pass (visibility), see stage 5 for one broken dispatch |
| Executed | `open_negotiation` with `counterpartyKind: 'landlord'`/`profileId: 'neg-landlord-standard'` resolves `landlordReputationKey(state, subjectId)` and reads the named lessor score (`advanced-systems.ts:467-478`) | source-verified | pass |
| Executed | `settle_negotiated_lease` binds the accepted session to `landlord-hansen` when `session.counterpartyId` matches a catalog lessor (otherwise falls back to the first lessor) (`leases.ts:695-800`) | source-verified | pass |
| Effective | `negotiate_lease` / `request_rent_renegotiation` / `decide_rent_renegotiation` all resolve `landlordReputationKey(state, leaseId)` for pricing | source-verified | pass |
| Effective | `lease_pasture` creates the agreement with **no `landlordId`**, so its standing key is the abstract `landlord` | source-verified | **fail (LL-M1)** |
| Observable | `get_reputation('landlord-hansen')` → named record; `get_reputation('landlord')` → redirected to the active lessor; observation `reputation[]` includes both rows | source-verified | pass with stale abstract row (LL-M5) |
| Settled | `environmentalQualityBreakdown.landlordStandingCents` reads `landlordReputationKey(state)` (`scoring.ts:684-686`) | source-verified | pass |
| Repeatable | Reputation is persisted on state and is not reset at year rollover | source-verified | pass |

## Complete trace

1. `TOOL_REGISTRY` includes `leasesToolEntries`, `landAuctionsToolEntries`, `communityToolEntries`,
   `advancedSystemsToolEntries` (`tools/registry.ts`). `TOOL_BY_NAME` throws on duplicates.
2. `providerVisibleTools()` admits all of them (`placeholder !== true`, `agentSafe !== false`).
   `availableToolsForState` applies no `available`/`prerequisite` gate to any landlord tool.
3. `validateToolArgs` uses the closed per-domain schema (`validationSchemaFor(domain, true)`) for
   generated tools; see [verification.md](verification.md) for the schema table.
4. `open_negotiation` → `createNegotiationSession` (`negotiation.ts:373`) → `state.negotiation.sessions`
   (persisted); `state.negotiation.lastNegotiationYearIndex/Day`.
5. `create_lease` → `createLeaseAgreement` → `state.leases.agreements` + `state.land.parcels`
   (tenure leased, annualRentCents) + `state.fields`.
6. Night: `lending-night.ts:177-178` runs `settleDueCropShare` then `renewLeasesOnNoticeDay`;
   `obligations-night.ts:393` `leaseRentNight`; `financial-lifecycle.ts` expires sessions and
   renegotiations and emits notices.
7. Observation: `namedDeadlines` publishes `lease:*:notice`, `lease:*:renewal`,
   `negotiation:*:expiry`; `reputation[]` published from the persisted map.
8. NAV: `computeNav` → `environmentalQualityBreakdown` → `landlordStandingCents`.

## Findings

- LL-M1: `lease_pasture` leaves `landlordId` undefined → grazing standing lands on the abstract key.
- LL-M5: `reputationReport` shows the pre-seeded abstract `landlord` row alongside the named lessor.
- LL-L2: `open_negotiation` reports `resolvedReputationKey: 'landlord'` for a lease negotiation
  because its `subjectId` is a parcel id.

## Status

**Partially functional** — identity is real and named for crop leases and the opening scenario, but
not universal (grazing leases omit the named lessor) and the reputation readout can show a stale
parallel key. Evidence: source-verified only; no runtime probe.
