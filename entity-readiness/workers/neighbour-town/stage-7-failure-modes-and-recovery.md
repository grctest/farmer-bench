# Stage 7 — Failure modes and recovery

Verifies that each enumerated rejection is specific, non-destructive and recoverable.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Missing counterparty key | `trade_with_neighbour`, `donate`, `file_complaint` with unknown id | phase M/A/E | `UNKNOWN_NEIGHBOUR` before any mutation | n/a | state unchanged | specific code | n/a | tools/registry/community.ts:713-715,1177-1180,1349-1353 | source-verified |
| Out-of-range standing / forged band | no tool arg named standing/band/score | schema closed | engine deltas only; `clampScore`/`clampStanding`; `ignoredArgs` for price/magnitude overrides | n/a | bounds enforced by assertReputation/assertCommunity | codes + ignoredArgs | n/a | reputation.ts#clampScore:314; community.ts:632; invariants-community.ts:12,195 | source-verified |
| Blocked sale on low standing | `buyerStandingBlock` blacklist / `neighbourSaleBlock` | phase M/A/E | `BUYER_SUSPENDED` with `appeal_contract_default`; safety blocks name enablingTool | Night inspection lottery can blacklist | no cash/inventory movement on rejection | specific code + enablingTool | n/a | buyer-standing.ts#buyerStandingBlock:84; community.ts#neighbourSaleBlock:322; markets.ts:1018 | source-verified |
| Missed lease notice / caller-forged band | `give_lease_notice`, `negotiate_lease` | phase M/A/E | missing notice auto-renews at day 185 via `renewLeasesOnNoticeDay`; forged `managerId` → `UNAUTHORIZED_BINDING` | Night renewal pass | notice key persisted in programsState | notice codes | rent changes once at Night | tools/registry/leases.ts:1281; lease-engine.ts#renewLeasesOnNoticeDay:1193; community.ts:1408-1420 | source-verified |
| Recovery path | `respond_to_complaint`, `return_equipment`, `resetFoodBankIntake` | phase M/A/E / Night | restores standing, returns machine, resets intake cap | Night reset | notices consumed, loans closed | COMPLAINT_RESPONDED notice | mitigation debit posted | tools/registry/community.ts:1084,1485; community.ts#resetFoodBankIntake:279 | source-verified (partial: response does not mirror reputation, CF-02) |

## Full trace

**Public tool/action and exact schema.** Rejections are returned as `code` + `data` from the handler; no throw reaches the agent for the listed cases.

**Registration and availability.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY:401` builder, `orderedTools` spread of `communityToolEntries` at `:194`; `TOOL_BY_NAME` uniqueness check at `:453`. `availableToolsForState():519` filters `toolsForPhase():502`; community entries declare `phase: 'M/A/E'` (or `'*'` for reads) and no `available`/`prerequisite`, so they are admitted in every open phase

**Dispatcher path.** `runner/tool-validation.ts#validateToolArgs:39` uses `validationInputSchema ?? inputSchema`; `registry-types.ts#normalizeToolArgKeys:311` mirrors snake_case ids at the invoke boundary; `runner/dispatcher.ts#invokeTool:805` → `#invokeToolCore:888` validates at `:1191` Unknown keys fail schema validation before the handler.

**Handler and engine mutation.** Unknown neighbour/product/lot, safety holds, stale complaint notices, duplicate donation transfer ids and unauthorized lease binding all return specific codes without mutating state. `deriveDonationTransferId` (community.ts:253) is engine-derived from clock + source lot, so replay cannot mint a second standing gain.

**Scheduler/Night.** `engine/tick.ts#runTick:80` fixed order; `finance-system.ts#financeNight` runs `communityComplaintsNight` (incl. `applyCommunityComplaintEvents`/`resetFoodBankIntake` at `finance/lifecycle-night.ts:24,29`) and `inspectionLotteryNight` A missed lease notice auto-renews at the published day-185 deadline; an open equipment loan persists until `return_equipment`.

**Observation / ledger / NAV.** `engine/observe.ts#buildObservation:2170` with `engine/observe-views.ts:1311-1328` (`community`, `neighbours`) and `:3019-3029` (`reputation`); `communityObservationBlock` at `engine/community.ts:947`, `communityAlerts` at `:1179`. `engine/scoring.ts#environmentalQualityBreakdown:336` prices `state.neighbours[].standing` at `:397-410` with `STANDING_CENTS_PER_POINT = 400` (:244) and a separate landlord bucket at `:423`; `scoreFarmRun:930` consumes it

**Stage conclusion.** Rejections are specific and non-destructive. Recovery is partial where the response path restores only the standing store and leaves the reputation mirror behind (CF-02).

## Stage verdict

**Partially functional.**

Gates: Exposed pass; Reachable pass; Executed pass; Effective pass for stated codes; Observable pass; Settled partial (CF-02); Repeatable not probed.
