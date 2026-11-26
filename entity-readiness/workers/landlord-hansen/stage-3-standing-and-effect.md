# Stage 3 — Standing and effect

Verifies that the published 0..100 score, bands and multipliers change real price, terms or fees from persisted state.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Neutral baseline and bands | `get_reputation`, `get_community` | phase `*` | `DEFAULT_REPUTATION_SCORE=50`; `reputationBand`: trusted≥85/good≥65/neutral≥35/watch≥15/blacklisted | n/a | score clamped 0..100 by clampScore and assertReputation | band in both reads | no direct NAV effect for reputation | reputation.ts#DEFAULT_REPUTATION_SCORE:49, #reputationBand:65, #clampScore:314; invariants-community.ts#assertReputation:195 | source-verified |
| Price/terms multipliers | `trade_with_neighbour` prices from standing | phase M/A/E | `neighbourPriceCents` uses `communityStandingMultiplier` (sell) / `communityTermsMultiplier` (buy) | n/a | standing from state.neighbours, never caller | trade result unitPriceCents | settled cash via applyCashLedger / sellSpotLot | tools/registry/community.ts#neighbourPriceCents:97; community.ts#communityStandingMultiplier:129, #communityTermsMultiplier:137 | source-verified |
| Reputation multipliers exist but are inert for this entity | no tool accepts a reputation score | n/a | `reputationPriceMultiplier(50)=1.000`; `reputationTermsMultiplier(50)=1.000`; `reputationServiceFeeMultiplier(50)=1.000` | n/a | state-derived only | observe-views.buyerStanding prices multiplier for sale counterparties | no sale outlet reads `landlord-hansen` (via `landlordReputationKey(state, leaseId)` → `lease.landlordId`)` standing | reputation.ts#reputationPriceMultiplier:75, #reputationTermsMultiplier:81, #reputationServiceFeeMultiplier:93; buyer-standing.ts#getBuyerStanding:42 | source-verified (gap) |

## Full trace

**Public tool/action and exact schema.** Score/band are read through `get_reputation` and `get_community`; no tool accepts a `standing`, `score`, `band` or `multiplier` argument.

**Registration and availability.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY:401` builder, `orderedTools` spread of `communityToolEntries` at `:194`; `TOOL_BY_NAME` uniqueness check at `:453`. `availableToolsForState():519` filters `toolsForPhase():502`; community entries declare `phase: 'M/A/E'` (or `'*'` for reads) and no `available`/`prerequisite`, so they are admitted in every open phase

**Dispatcher path.** `runner/tool-validation.ts#validateToolArgs:39` uses `validationInputSchema ?? inputSchema`; `registry-types.ts#normalizeToolArgKeys:311` mirrors snake_case ids at the invoke boundary; `runner/dispatcher.ts#invokeTool:805` → `#invokeToolCore:888` validates at `:1191`

**Handler and engine mutation.** `landlord-hansen` (via `landlordReputationKey(state, leaseId)` → `lease.landlordId`)` starts at 50. `communityStandingBand` (ally/friendly/neutral/strained/hostile) is a different band from `reputationBand` (trusted/good/neutral/watch/blacklisted); the two stores are not mirrored by this counterparty (CF-02). `reputationPriceMultiplier` and `reputationTermsMultiplier` are live for buyer ids via `buyer-standing.ts`, but `renewLeasesOnNoticeDay:1221`, `leaseRentNight:315`, `negotiate_lease:1437`, `decide_rent_renegotiation:1474` all write/read the named key; the NAV consumer does not. The starting lease has no `landlordId`, so these resolve to `landlord` until a new lease is created

**Scheduler/Night.** `engine/tick.ts#runTick:80` fixed order; `finance-system.ts#financeNight` runs `communityComplaintsNight` (incl. `applyCommunityComplaintEvents`/`resetFoodBankIntake` at `finance/lifecycle-night.ts:24,29`) and `inspectionLotteryNight`

**Observation / ledger / NAV.** `engine/observe.ts#buildObservation:2170` with `engine/observe-views.ts:1311-1328` (`community`, `neighbours`) and `:3019-3029` (`reputation`); `communityObservationBlock` at `engine/community.ts:947`, `communityAlerts` at `:1179`. Note the mislabeled observation multiplier (CF-04). `engine/scoring.ts#environmentalQualityBreakdown:336` prices `state.neighbours[].standing` at `:397-410` with `STANDING_CENTS_PER_POINT = 400` (:244) and a separate landlord bucket at `:423`; `scoreFarmRun:930` consumes it lease standing moves rent and rent renegotiation and is priced at 400¢/point **only if the generic `landlord` score moves**; named-lessor standing therefore never reaches NAV, and the opening lease is unbound

**Stage conclusion.** lease standing moves rent and rent renegotiation and is priced at 400¢/point **only if the generic `landlord` score moves**; named-lessor standing therefore never reaches NAV, and the opening lease is unbound `scoring.ts#environmentalQualityBreakdown:423` calls `landlordReputationKey(state)` with **no** `leaseId`, so it reads generic `landlord`, not `landlord-hansen`; `negotiation.ts#counterpartyKind:44` recognizes only `landlord` and classifies the named id as `unknown`

## Stage verdict

**Partially functional.**

Gates: Exposed pass; Reachable pass; Executed pass; Effective partial (entity findings); Observable partial (CF-02/CF-04); Settled partial; Repeatable not probed.
