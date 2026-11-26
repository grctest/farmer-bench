# Stage 6 — Observation and alerts

Verifies that standing band, geometry where relevant and next enabling tool are disclosed.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Standing and band disclosed | `get_community`, `get_reputation`, `buildObservation` | phase `*` | communityReport maps per-neighbour standing/band/distance/bearing/sensitiveCrop/waterBody | alerts published by communityAlerts | state-derived | neighbours + community + reputation views | n/a | community.ts#communityReport:379, #communityAlerts:1179; observe-views.ts:1311-1328,3019 | source-verified |
| Next enabling tool | `get_drift_risk`, complaint notices | phase `*` / M/A/E | `neighbourSaleBlock` and donation rejections name enablingTool | notices carry enablingTool | notices persisted | observe-alerts + day prompt | n/a | community.ts#neighbourSaleBlock:322; tools/registry/community.ts:147-188,1603-1628 | source-verified |
| Hidden change risk | reputation vs standing | n/a | trade price/terms use `communityStandingMultiplier/TermsMultiplier` on the standing store; the `neighbour:<id>` reputation store is not priced; NAV uses the standing store at 400¢/point with donation neutralization ( orchard never earns donated points ) | n/a | two stores | two different scores for one id | NAV reads only standing store | observe.ts:2404; scoring.ts:397-423 | source-verified (CF-02/CF-04) |

## Full trace

**Public tool/action and exact schema.** `get_community`/`get_reputation` are phase `*`; `buildObservation` is a read-only engine projection.

**Registration and availability.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY:401` builder, `orderedTools` spread of `communityToolEntries` at `:194`; `TOOL_BY_NAME` uniqueness check at `:453`. `availableToolsForState():519` filters `toolsForPhase():502`; community entries declare `phase: 'M/A/E'` (or `'*'` for reads) and no `available`/`prerequisite`, so they are admitted in every open phase

**Dispatcher path.** `runner/tool-validation.ts#validateToolArgs:39` uses `validationInputSchema ?? inputSchema`; `registry-types.ts#normalizeToolArgKeys:311` mirrors snake_case ids at the invoke boundary; `runner/dispatcher.ts#invokeTool:805` → `#invokeToolCore:888` validates at `:1191`

**Handler and engine mutation.** `engine/observe.ts#buildObservation:2170` with `engine/observe-views.ts:1311-1328` (`community`, `neighbours`) and `:3019-3029` (`reputation`); `communityObservationBlock` at `engine/community.ts:947`, `communityAlerts` at `:1179`

**Scheduler/Night.** `engine/tick.ts#runTick:80` fixed order; `finance-system.ts#financeNight` runs `communityComplaintsNight` (incl. `applyCommunityComplaintEvents`/`resetFoodBankIntake` at `finance/lifecycle-night.ts:24,29`) and `inspectionLotteryNight` `communityAlerts` surfaces complaint notices with neighbour ids and codes.

**Observation / ledger / NAV.** `engine/scoring.ts#environmentalQualityBreakdown:336` prices `state.neighbours[].standing` at `:397-410` with `STANDING_CENTS_PER_POINT = 400` (:244) and a separate landlord bucket at `:423`; `scoreFarmRun:930` consumes it The per-neighbour `community` band is an average band; the neighbour list shows raw standing but not the per-id band, while `get_community` does.

**Stage conclusion.** Standing changes are observable through at least one read tool; the split stores and mislabeled multiplier are agent friction, not hidden state.

## Stage verdict

**Partially functional.**

Gates: Exposed pass; Reachable pass; Executed pass; Effective pass; Observable partial (CF-02/CF-04); Settled pass; Repeatable not probed.
