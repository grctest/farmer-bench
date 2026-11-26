# Stage 2 — Discovery and interaction

Verifies that an agent can discover the stakeholder and initiate the documented interaction through a public tool.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Discovery via observation | `get_community`, `get_reputation`, `buildObservation.neighbours` | phase `*`, no prerequisite domain | communityReport / reputationReport | n/a | state.neighbours; state.reputation | `engine/observe.ts#buildObservation:2170` with `engine/observe-views.ts:1311-1328` (`community`, `neighbours`) and `:3019-3029` (`reputation`); `communityObservationBlock` at `engine/community.ts:947`, `communityAlerts` at `:1179` | n/a | engine/observe.ts:2170; engine/observe-views.ts:1311,3019; community.ts#communityReport:379 | source-verified |
| Public interaction | `trade_with_neighbour` (buy|sell), `share_equipment`, `donate`, `file_complaint`, `negotiate_lease` | order 85-89, phase M/A/E | handler mutates inventory/cash/standing | n/a (synchronous) | inventory, ledger, neighbours[].standing, loans | result codes + get_community | postLedgerEntry / accountBalanceCents | tools/registry/community.ts#communityToolEntries:271; #trade_with_neighbour:703; #donate:1163 | source-verified |
| Caller cannot forge identity | neighbourId resolved by `findNeighbour` | no caller-supplied score field | UNKNOWN_NEIGHBOUR rejection | n/a | no mutation on rejection | specific code | n/a | community.ts#findNeighbour:222; registry/community.ts:713-715,1177-1180 | source-verified |

## Full trace

**Public tool/action and exact schema.** catalog id `landlord-hansen` in `landlords.json` (40 acres) and `NAMED_LANDLORD_ID = 'landlord-hansen'`; **the opening lease omits `landlordId`** (`engine/scenario.ts#buildStartingState:357-362`), so the named key is only bound after a `create_lease` is discoverable through `get_community`/`get_reputation`; the documented interaction is reachable via landlord-appropriate handlers in `communityToolEntries` (orders 83-91) and lease/market handlers where applicable.

**Registration and availability.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY:401` builder, `orderedTools` spread of `communityToolEntries` at `:194`; `TOOL_BY_NAME` uniqueness check at `:453`. `availableToolsForState():519` filters `toolsForPhase():502`; community entries declare `phase: 'M/A/E'` (or `'*'` for reads) and no `available`/`prerequisite`, so they are admitted in every open phase There is no `available` predicate for community tools, so no hidden enabling state is required.

**Dispatcher path.** `runner/tool-validation.ts#validateToolArgs:39` uses `validationInputSchema ?? inputSchema`; `registry-types.ts#normalizeToolArgKeys:311` mirrors snake_case ids at the invoke boundary; `runner/dispatcher.ts#invokeTool:805` → `#invokeToolCore:888` validates at `:1191` Handler args are echo-checked (`ignoredArgs`) for forbidden economics such as `feeCents`, `priceCents` and `magnitude`.

**Handler and engine mutation.** `trade_with_neighbour` (`:703`) settles cash/inventory and adjusts neighbour standing +1 buy/+2 sell; `share_equipment` (`:959`) books a state-derived capped fee and a loan due 30 days out; `donate` (`:1163`) writes receipts, cash/inventory and standing; `file_complaint` (`:1341`) docks standing; `negotiate_lease` (`:1400`) records a rent request. Every mutation is guarded by a specific rejection code.

**Scheduler/Night.** `engine/tick.ts#runTick:80` fixed order; `finance-system.ts#financeNight` runs `communityComplaintsNight` (incl. `applyCommunityComplaintEvents`/`resetFoodBankIntake` at `finance/lifecycle-night.ts:24,29`) and `inspectionLotteryNight` Open equipment loans and complaint notices persist across ticks and are checked by invariants.

**Observation / ledger / NAV.** `engine/observe.ts#buildObservation:2170` with `engine/observe-views.ts:1311-1328` (`community`, `neighbours`) and `:3019-3029` (`reputation`); `communityObservationBlock` at `engine/community.ts:947`, `communityAlerts` at `:1179`. `engine/scoring.ts#environmentalQualityBreakdown:336` prices `state.neighbours[].standing` at `:397-410` with `STANDING_CENTS_PER_POINT = 400` (:244) and a separate landlord bucket at `:423`; `scoreFarmRun:930` consumes it

**Stage conclusion.** Correct agents can arrive and act; no caller-forged standing or price reaches settlement.

## Stage verdict

**Fully functional.**

Gates: Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable not probed.
