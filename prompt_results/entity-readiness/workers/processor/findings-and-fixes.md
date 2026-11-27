# Findings and fixes — processor counterparty

All findings are `source-verified` from current `src/farmbench` under the fixed lens **seed 1 / ruleset `standard` / default opening scenario / horizon 365 days (1 crop year)**. No runtime success is claimed. Severity: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

## CF-01 — High — Advertised standing writers `recordCommunityReputation` / `recordWelfareReputation` are dead helpers

**Claim.** `src/farmbench/engine/reputation.ts#recordCommunityReputation:261` builds `neighbour:<id>` and `#recordWelfareReputation:239` moves `COUNTERPARTY.processor`, but repo-wide grep finds no caller in `src/` or `tests/`. The live writes are inlined instead: `tools/registry/community.ts#commitDonation:235-252` and `#file_complaint:1377-1383` call `adjustReputation(..., neighbourReputationKey(id), ...)`, and processor standing is moved by direct `adjustReputation` calls in `engine/livestock.ts:703`, `tools/registry/animal-care.ts:1598`, `tools/registry/programs.ts:897,915`. A caller relying on the documented function as the single authority gets no effect.

**Fix.** In `src/farmbench/engine/reputation.ts#recordCommunityReputation:261`, make `tools/registry/community.ts#commitDonation` and `#file_complaint` call it (passing the bare neighbour id, not a pre-prefixed key), and add an explanatory alias at `#recordWelfareReputation:239` that the processor paths call instead of raw `adjustReputation`. Keep the `neighbour:<id>` key construction in one function.

**Positive regression.** A donation and a complaint each produce exactly one bounded `neighbour:<id>` reputation write, matching `state.neighbours[].standing`, and the stored key is `neighbour:processor`.

**Negative regression.** Calling `recordCommunityReputation(state, 'processor', +5, 'probe')` from a unit test leaves state unchanged until the fix; after the fix it increments only that one key by exactly 5 and clamps at 100.

## PR-01 — High — Processor standing gates admission but never prices the sale

**Claim.** `tools/registry/markets.ts#send_to_processing:1010` calls `buyerStandingBlock(state, 'processor')` and prices each product from `catalog.products.base_price` only; `tools/registry/markets-tool-sell-spot.ts:184` prices even a processor-destination sale from `counterpartySalePriceCents(state, COUNTERPARTY.elevator, crop)`. `engine/observe-views.ts:815-828` publishes a processor-band `readQuoteCentsPerHead`, but no settlement handler consumes it. `reputationPriceMultiplier(50)=1.0` and `reputationTermsMultiplier(50)=1.0` stay irrelevant to processor cash.

**Fix.** In `src/farmbench/tools/registry/markets.ts#send_to_processing`, use `getBuyerStanding(state, 'processor').priceMultiplier` on the catalog base price, and in `src/farmbench/tools/registry/markets-tool-sell-spot.ts:184` pass the resolved `deliveryDest` (not `COUNTERPARTY.elevator`) to `counterpartySalePriceCents` for all buyer outlets.

**Positive regression.** Raising `processor` standing from 50 to 85 changes the paid price by the published +3.5% (and the read quote matches the settled price).

**Negative regression.** A blacklisted processor still returns `BUYER_SUSPENDED` with no cash movement; a caller-supplied `priceCents` is ignored (`CALLER_PRICING_IGNORED`).

## CF-02 — Medium — Two standing stores can diverge with no cross-store invariant

**Claim.** `state.neighbours[].standing` (written by `trade_with_neighbour`, `share_equipment`, `respond_to_complaint` and Night complaints) and `state.reputation.counterparties[neighbour:<id>].score` (written only by `commitDonation` and `file_complaint`) are independent. `get_reputation` returns one score and `get_community`/`buildObservation.neighbours` return another; `assertCommunity:12` and `assertReputation:195` in `engine/state/invariants-community.ts` check bounds and ids but never compare them. For processor a trade raises standing while `get_reputation('processor')` stays at its seeded 50.

**Fix.** In `src/farmbench/tools/registry/community.ts#trade_with_neighbour:776,942`, `#share_equipment:1062` and `#respond_to_complaint:1565`, write the reputation mirror through `engine/reputation.ts#recordCommunityReputation:261` in the same state transition; add a cross-store check in `engine/state/invariants-community.ts#assertReputation:195` or document the split explicitly and rename the reputation score to avoid implying it is trade standing.

**Positive regression.** After a successful neighbour trade both `get_community.neighbours[id].standing` and `get_reputation(counterpartyId='processor').score` move by the same delta and pass `assertStateInvariants` on the next tick.

**Negative regression.** A caller forges `standing` or `score` in tool args: neither store changes, and the next tick still passes invariants; current source leaves the two stores different after a trade.

## CF-03 — Medium — Provider-facing schema omits several handler argument aliases

**Claim.** `tools/input-schema-fallbacks.json` gives `get_reputation` only `counterpartyId`, while `tools/registry/community.ts#get_reputation:283-288` also accepts `counterparty_id` and `id`. `trade_with_neighbour` handler accepts `neighbour_id` but its schema lists only `neighbourId`; `negotiate_lease` accepts `managerId`/`manager_id` but its schema lists neither; `share_equipment` accepts `mode`/`neighbour_id`. `exportToolSchemas():607` publishes the closed set, so a provider that follows the published schema cannot use those aliases even though `normalizeToolArgKeys():311` mirrors only snake_case ids.

**Fix.** Extend `src/farmbench/tools/input-schema-fallbacks.json` entries for `get_reputation`, `trade_with_neighbour`, `negotiate_lease`, `share_equipment` and `donate` with the exact alias names read by their handlers, and add `id`/`mode` to `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` only if they should be normalized rather than published.

**Positive regression.** A provider sends `get_reputation {id: 'processor'}` and receives the record instead of a validation rejection; schema and handler accept the same keys.

**Negative regression.** A provider sends an unknown key such as `forgedStanding: 100`; validation rejects it and state is unchanged.

## CF-04 — Low — Observation mislabels the neighbour terms multiplier

**Claim.** `engine/observe.ts:2404` publishes co-op `communityTermsMultiplier: communityStandingNavHint(state)`, i.e. the **average NAV hint**, not `engine/community.ts#communityTermsMultiplier:137` used by `neighbourPriceCents` at `tools/registry/community.ts:102`. The number shown to the agent is not the number applied to a trade.

**Fix.** In `src/farmbench/engine/observe.ts:2404`, import and call `communityTermsMultiplier` on the resolved neighbour standing (or rename the field to `communityStandingNavHint` in the observation type at `:1743`) so the published value matches the applied multiplier.

**Positive regression.** The observation field equals `communityTermsMultiplier(neighbour.standing)` for the neighbour the agent is about to trade with.

**Negative regression.** With divergent standings the field no longer equals the standing-average hint; the agent can reconcile quote to observation.

## CF-05 — Low — `get_drift_risk` is crop-blind and advisory-only

**Claim.** `tools/registry/community.ts#get_drift_risk:1598` computes `driftComplaintRisk(state, {windMs, windDirectionDeg})` without a `sprayedCropId`, so the crop-specific adjacency test in `engine/community.ts#neighbourIsDriftExposed:547` and the complaint-path deposition in `engine/crop-interventions.ts#applySprayDriftComplaints:242` are not reflected in the published risk number. It posts no state and names `spray_field` as its enabling tool.

**Fix.** Add an optional `cropId` argument to `get_drift_risk` in `tools/registry/community.ts#get_drift_risk`, thread it to `driftComplaintRisk(state, weather, cropId)`, and add `cropId` to the `get_drift_risk` entry in `tools/input-schema-fallbacks.json`.

**Positive regression.** Passing `cropId` for the crop actually sprayed returns the same exposure set the complaint path will use.

**Negative regression.** Omitting `cropId` keeps the current broad risk and does not mutate state; a forged wind value changes only the advisory read.

