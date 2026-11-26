# Findings and fixes — regulator counterparty

All findings are `source-verified` from current `src/farmbench` under the fixed lens **seed 1 / ruleset `standard` / default opening scenario / horizon 365 days (1 crop year)**. No runtime success is claimed. Severity: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

## CF-01 — High — Advertised standing writers `recordCommunityReputation` / `recordWelfareReputation` are dead helpers

**Claim.** `src/farmbench/engine/reputation.ts#recordCommunityReputation:261` builds `neighbour:<id>` and `#recordWelfareReputation:239` moves `COUNTERPARTY.processor`, but repo-wide grep finds no caller in `src/` or `tests/`. The live writes are inlined instead: `tools/registry/community.ts#commitDonation:235-252` and `#file_complaint:1377-1383` call `adjustReputation(..., neighbourReputationKey(id), ...)`, and processor standing is moved by direct `adjustReputation` calls in `engine/livestock.ts:703`, `tools/registry/animal-care.ts:1598`, `tools/registry/programs.ts:897,915`. A caller relying on the documented function as the single authority gets no effect.

**Fix.** In `src/farmbench/engine/reputation.ts#recordCommunityReputation:261`, make `tools/registry/community.ts#commitDonation` and `#file_complaint` call it (passing the bare neighbour id, not a pre-prefixed key), and add an explanatory alias at `#recordWelfareReputation:239` that the processor paths call instead of raw `adjustReputation`. Keep the `neighbour:<id>` key construction in one function.

**Positive regression.** A donation and a complaint each produce exactly one bounded `neighbour:<id>` reputation write, matching `state.neighbours[].standing`, and the stored key is `neighbour:regulator`.

**Negative regression.** Calling `recordCommunityReputation(state, 'regulator', +5, 'probe')` from a unit test leaves state unchanged until the fix; after the fix it increments only that one key by exactly 5 and clamps at 100.

## RG-01 — High — Regulator standing has no downstream consumer

**Claim.** `engine/reputation.ts#recordViolationReputation:224` writes `COUNTERPARTY.regulator` with −12 severe / −4 otherwise and is called from `engine/compliance.ts:366,494` and `engine/finance/compliance-night.ts:119`. Grep finds no `getBuyerStanding(state, 'regulator')`, no `getReputationScore(state, 'regulator')` outside writes, and no scoring bucket for it. `buyer-standing.ts#getBuyerStanding:42` is keyed by sale counterparties only. The documented "standing changes price, terms or service fees" is false for this counterparty.

**Fix.** In `src/farmbench/engine/buyer-standing.ts#getBuyerStanding:42`, fold a regulator-compliance factor into `priceMultiplier`/`termsMultiplier` (e.g. multiply by `reputationServiceFeeMultiplier` of the regulator score) and consume it in `market-sale-paths.ts#settledLotPriceCents`; or scope the reputation record to compliance notices and correct `lat.md/community-welfare.md` to say it is non-pricing.

**Positive regression.** After a severe violation the next settled sale pays the published lower multiplier and the observation shows both scores.

**Negative regression.** A clean run leaves regulator standing at the seeded 50 and prices unchanged; a caller cannot set the regulator score through any tool.

## CF-02 — Medium — Two standing stores can diverge with no cross-store invariant

**Claim.** `state.neighbours[].standing` (written by `trade_with_neighbour`, `share_equipment`, `respond_to_complaint` and Night complaints) and `state.reputation.counterparties[neighbour:<id>].score` (written only by `commitDonation` and `file_complaint`) are independent. `get_reputation` returns one score and `get_community`/`buildObservation.neighbours` return another; `assertCommunity:12` and `assertReputation:195` in `engine/state/invariants-community.ts` check bounds and ids but never compare them. For regulator a trade raises standing while `get_reputation('regulator')` stays at its seeded 50.

**Fix.** In `src/farmbench/tools/registry/community.ts#trade_with_neighbour:776,942`, `#share_equipment:1062` and `#respond_to_complaint:1565`, write the reputation mirror through `engine/reputation.ts#recordCommunityReputation:261` in the same state transition; add a cross-store check in `engine/state/invariants-community.ts#assertReputation:195` or document the split explicitly and rename the reputation score to avoid implying it is trade standing.

**Positive regression.** After a successful neighbour trade both `get_community.neighbours[id].standing` and `get_reputation(counterpartyId='regulator').score` move by the same delta and pass `assertStateInvariants` on the next tick.

**Negative regression.** A caller forges `standing` or `score` in tool args: neither store changes, and the next tick still passes invariants; current source leaves the two stores different after a trade.

## CF-03 — Medium — Provider-facing schema omits several handler argument aliases

**Claim.** `tools/input-schema-fallbacks.json` gives `get_reputation` only `counterpartyId`, while `tools/registry/community.ts#get_reputation:283-288` also accepts `counterparty_id` and `id`. `trade_with_neighbour` handler accepts `neighbour_id` but its schema lists only `neighbourId`; `negotiate_lease` accepts `managerId`/`manager_id` but its schema lists neither; `share_equipment` accepts `mode`/`neighbour_id`. `exportToolSchemas():607` publishes the closed set, so a provider that follows the published schema cannot use those aliases even though `normalizeToolArgKeys():311` mirrors only snake_case ids.

**Fix.** Extend `src/farmbench/tools/input-schema-fallbacks.json` entries for `get_reputation`, `trade_with_neighbour`, `negotiate_lease`, `share_equipment` and `donate` with the exact alias names read by their handlers, and add `id`/`mode` to `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` only if they should be normalized rather than published.

**Positive regression.** A provider sends `get_reputation {id: 'regulator'}` and receives the record instead of a validation rejection; schema and handler accept the same keys.

**Negative regression.** A provider sends an unknown key such as `forgedStanding: 100`; validation rejects it and state is unchanged.

## RG-02 — Medium — Late filings double-count the regulator hit

**Claim.** `engine/compliance.ts:366-377` applies `recordViolationReputation(next, requirement.id, severe)` (−4/−12) and then `adjustReputation(next, COUNTERPARTY.regulator, evaluation.reputationDelta, ...)` with `reputationHit` values of −2/−3 from `engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS`. One missed filing therefore costs −6 to −15 in the same key, which is not the published −4/−12 band the prompt cites.

**Fix.** Choose one authority in `src/farmbench/engine/compliance.ts:366-377`: either remove the `adjustReputation(...evaluation.reputationDelta)` call or stop calling `recordViolationReputation` for filing misses and keep `reputationHit` as the single published table.

**Positive regression.** One missed `acreage_report` moves regulator standing by exactly the published single hit (−4 or the chosen table value) and records one reason.

**Negative regression.** A clean filing leaves the score unchanged; repeated misses clamp at 0 without underflow.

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

