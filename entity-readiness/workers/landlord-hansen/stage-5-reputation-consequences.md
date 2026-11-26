# Stage 5 — Reputation consequences

Verifies that the correct key is written and read by a later interaction.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Correct key | `get_reputation('landlord-hansen` (via `landlordReputationKey(state, leaseId)` → `lease.landlordId`)')` | phase `*` | `renewLeasesOnNoticeDay:1221`, `leaseRentNight:315`, `negotiate_lease:1437`, `decide_rent_renegotiation:1474` all write/read the named key; the NAV consumer does not. The starting lease has no `landlordId`, so these resolve to `landlord` until a new lease is created | Night passes write reputation for violations/leases | state.reputation.counterparties[landlord-hansen` (via `landlordReputationKey(state, leaseId)` → `lease.landlordId`)] | reputation view shows id/band | no direct NAV credit | reputation.ts#recordCommunityReputation:261, #recordWelfareReputation:239, #landlordReputationKey:136, #recordViolationReputation:224 | source-verified |
| Dead advertised writer | none | n/a | repo-wide grep finds zero callers for `recordCommunityReputation` and `recordWelfareReputation`; live writes are inlined | n/a | no state effect from those helpers | n/a | n/a | reputation.ts:239,261; community.ts#neighbourReputationKey:628; tools/registry/community.ts:235-252,1377-1383 | source-verified (finding CF-01) |
| Later interaction reads standing | `trade_with_neighbour`, `negotiate_lease`, `send_to_processing` | phase M/A/E | reads persisted standing from state, not a caller label | Night reads same keys | assertReputation bounds | observations show score/band | settlement uses state-derived values | tools/registry/community.ts:734-738,1437-1443; markets.ts:1018 | source-verified (partial) |

## Full trace

**Public tool/action and exact schema.** `get_reputation` reads `landlord-hansen` (via `landlordReputationKey(state, leaseId)` → `lease.landlordId`)`; no tool writes a score directly.

**Registration and availability.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY:401` builder, `orderedTools` spread of `communityToolEntries` at `:194`; `TOOL_BY_NAME` uniqueness check at `:453`. `availableToolsForState():519` filters `toolsForPhase():502`; community entries declare `phase: 'M/A/E'` (or `'*'` for reads) and no `available`/`prerequisite`, so they are admitted in every open phase

**Dispatcher path.** `runner/tool-validation.ts#validateToolArgs:39` uses `validationInputSchema ?? inputSchema`; `registry-types.ts#normalizeToolArgKeys:311` mirrors snake_case ids at the invoke boundary; `runner/dispatcher.ts#invokeTool:805` → `#invokeToolCore:888` validates at `:1191`

**Handler and engine mutation.** `renewLeasesOnNoticeDay:1221`, `leaseRentNight:315`, `negotiate_lease:1437`, `decide_rent_renegotiation:1474` all write/read the named key; the NAV consumer does not. The starting lease has no `landlordId`, so these resolve to `landlord` until a new lease is created `recordCommunityReputation` keys neighbours as `neighbour:<id>`; passing the catalog id `landlord-hansen` yields `landlord-hansen` (via `landlordReputationKey(state, leaseId)` → `lease.landlordId`)`.

**Scheduler/Night.** `engine/tick.ts#runTick:80` fixed order; `finance-system.ts#financeNight` runs `communityComplaintsNight` (incl. `applyCommunityComplaintEvents`/`resetFoodBankIntake` at `finance/lifecycle-night.ts:24,29`) and `inspectionLotteryNight` Compliance, lease and inspection passes write their keys at Night; neighbour complaint standing is updated nightly through `applyCommunityComplaintEvents`.

**Observation / ledger / NAV.** `engine/observe.ts#buildObservation:2170` with `engine/observe-views.ts:1311-1328` (`community`, `neighbours`) and `:3019-3029` (`reputation`); `communityObservationBlock` at `engine/community.ts:947`, `communityAlerts` at `:1179`. `engine/scoring.ts#environmentalQualityBreakdown:336` prices `state.neighbours[].standing` at `:397-410` with `STANDING_CENTS_PER_POINT = 400` (:244) and a separate landlord bucket at `:423`; `scoreFarmRun:930` consumes it

**Stage conclusion.** Correct keys are used at the live call sites, but the canonical helper advertised by docs is unwired and the two stores are not reconciled (CF-01/CF-02).

## Stage verdict

**Partially functional.**

Gates: Exposed pass; Reachable pass; Executed pass; Effective partial; Observable partial; Settled partial; Repeatable not probed.
