# Stage 4 — Spatial and setback interaction

Verifies that the documented drift/water/donation/lease seam consumes persisted neighbour geometry.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Spatial flags from state | `get_drift_risk`, `get_community` | order 91 phase `*` / order 84 phase `*` | `driftComplaintRisk` reads distance/bearing/sensitiveCrop/waterBody | Night complaint sweep uses same risk | neighbour fields validated by assertCommunity:12 | get_drift_risk exposes neighbours + risk | complaint → standing → NAV bucket | community.ts#neighbourIsDriftExposed:547, #driftComplaintRisk:568; crop-interventions.ts#applySprayDriftComplaints:242 | source-verified |
| Documented seam | `spray_field`, `apply_manure`, `donate`, `negotiate_lease` | phase M/A/E | `recordViolationReputation` applies −12 severe / −4 otherwise on compliance breaches (`engine/compliance.ts:366,494`) and on inspection lottery catches (`finance/compliance-night.ts:119`) | Night resolution where applicable | persisted notices/standing | specific enabling tools | settlement where a complaint or price follows | engine/manure-application.ts#manureSetbackCheck:597; tools/registry/manure.ts:477-505; tools/registry/community.ts:147-188 | source-verified (gap) |
| Gap | no tool accepts `distance_km` from a neighbour record | n/a | no interaction tool or sale outlet reads `regulator` standing: `buyer-standing.ts#getBuyerStanding:42` keys by buyer id, and no `getBuyerStanding(..., 'regulator')` caller exists; late filings take a second hit via `evaluation.reputationDelta` at `compliance.ts:373-377` | n/a | n/a | advisory only | n/a | no interaction tool or sale outlet reads `regulator` standing: `buyer-standing.ts#getBuyerStanding:42` keys by buyer id, and no `getBuyerStanding(..., 'regulator')` caller exists; late filings take a second hit via `evaluation.reputationDelta` at `compliance.ts:373-377` | source-verified (gap) |

## Full trace

**Public tool/action and exact schema.** `get_drift_risk` publishes continuous risk but accepts no crop id (CF-05). `spray_field` and `apply_manure` schemas expose `distanceToSensitiveM`/`distanceToWaterM` derived from state, not from the neighbour catalog row.

**Registration and availability.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY:401` builder, `orderedTools` spread of `communityToolEntries` at `:194`; `TOOL_BY_NAME` uniqueness check at `:453`. `availableToolsForState():519` filters `toolsForPhase():502`; community entries declare `phase: 'M/A/E'` (or `'*'` for reads) and no `available`/`prerequisite`, so they are admitted in every open phase

**Dispatcher path.** `runner/tool-validation.ts#validateToolArgs:39` uses `validationInputSchema ?? inputSchema`; `registry-types.ts#normalizeToolArgKeys:311` mirrors snake_case ids at the invoke boundary; `runner/dispatcher.ts#invokeTool:805` → `#invokeToolCore:888` validates at `:1191`

**Handler and engine mutation.** `recordViolationReputation` applies −12 severe / −4 otherwise on compliance breaches (`engine/compliance.ts:366,494`) and on inspection lottery catches (`finance/compliance-night.ts:119`)

**Scheduler/Night.** `engine/tick.ts#runTick:80` fixed order; `finance-system.ts#financeNight` runs `communityComplaintsNight` (incl. `applyCommunityComplaintEvents`/`resetFoodBankIntake` at `finance/lifecycle-night.ts:24,29`) and `inspectionLotteryNight` `applySprayDriftComplaints` (crop-interventions.ts:242) writes one `SPRAY_DRIFT_COMPLAINT` notice per exposed neighbour per work order and docks standing via `recordNeighbourComplaint`.

**Observation / ledger / NAV.** `engine/observe.ts#buildObservation:2170` with `engine/observe-views.ts:1311-1328` (`community`, `neighbours`) and `:3019-3029` (`reputation`); `communityObservationBlock` at `engine/community.ts:947`, `communityAlerts` at `:1179`. `engine/scoring.ts#environmentalQualityBreakdown:336` prices `state.neighbours[].standing` at `:397-410` with `STANDING_CENTS_PER_POINT = 400` (:244) and a separate landlord bucket at `:423`; `scoreFarmRun:930` consumes it

**Gap.** no interaction tool or sale outlet reads `regulator` standing: `buyer-standing.ts#getBuyerStanding:42` keys by buyer id, and no `getBuyerStanding(..., 'regulator')` caller exists; late filings take a second hit via `evaluation.reputationDelta` at `compliance.ts:373-377`

**Stage conclusion.** The seam is partially source-derived; geometry that is documented but not consumed is reported as a finding, not credited.

## Stage verdict

**Partially functional.**

Gates: Exposed pass; Reachable pass; Executed pass; Effective partial; Observable partial (CF-05); Settled pass for standing / partial for spatial; Repeatable not probed.
