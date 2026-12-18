# Gate 1 - Triggerable and reachable

**Verdict: Fully functional.**

A public tool or Night path can create each late-season failure the boundary could erase. The trigger is always a registered, phase-gated tool invocation or a Night system pass, never a test-only helper.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `get_observation` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, order 0, phase `*`, closed provider schema generated from handler reads by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`); `plant_field` and field-work orders (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, orders 11-24.9); `start_work_order` / activation (`src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`); livestock feed/sale (`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`); `buy_livestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`); marketing contracts (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`); perennial tools (`src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`); finance reads (`src/farmbench/tools/registry/finance.ts#financeToolEntries`). |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` is the immutable superset; `#availableToolsForState` filters by phase, domain prerequisite and farm state; `#providerVisibleTools` hides gated placeholders. Livestock mutation tools are gated on `hasDomain(state,'livestock')` (`src/farmbench/engine/active-domains.ts#hasDomain`); `get_observation` is phase `*`. |
| Handler | e.g. `src/farmbench/tools/registry/observe.ts#observeToolEntries` invokes `buildObservation`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` routes feed/water/sell. |
| Engine mutation | Tillage completion writes compaction/deep compaction (`src/farmbench/engine/crop-operations.ts`, lines 1940-1981, 2025); feed with a hazardous lot stamps a material-vector marker and farm episode (`src/farmbench/engine/livestock-movements.ts#transferMaterialVectorExposure`, `#appendMaterialVectorEpisode`); weed escapes raise the seedbank (`src/farmbench/engine/agronomy.ts`, lines 1481-1492). |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` runs the fixed sixteen-slot order (`#CANONICAL_SYSTEM_ORDER`); agronomy dynamics run every phase tick, finance/insurance/property tax on Night (`src/farmbench/engine/finance-system.ts#createFinanceSystem`), markets settle forward contracts at `src/farmbench/engine/market-system.ts` line 548. |
| Persisted state | `src/farmbench/engine/state/field-state.ts#FieldState` (`weedSeedbank`, `herbicideCarryover`, `compaction`, `deepCompaction`, `fieldHistory`, `perennialBlock`), `src/farmbench/engine/state/herd-state.ts#HerdState` (`disease`, `quarantineUntilDay`, `materialVectorEpisodeIds`), `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/community-state.ts#ReputationState`, `src/farmbench/engine/state/finance-state.ts#ObligationState`. |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`, `#deepCompactionCarryoverAlerts`, `#perennialPaybackAlerts`; `src/farmbench/engine/observe.ts#buildObservation`. |
| Recovery action | Tillage/deep rip (`deep_till` effect), `prune_perennial_block`, `thin_perennial_fruit`, vet treatment, `pay_off_lien`/`release_lien`, `collect_waste`. |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`; `src/farmbench/engine/community.ts#donationOutletDecision`. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown`. |
| Exact source symbols | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/agronomy.ts` (seedbank/carryover loop); `src/farmbench/engine/crop-operations.ts` (tillage compaction). |
| Evidence class | source-verified for the registry, tick and engine mutation anchors; committed-artifact for the tool-group inventory (`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`). |

## Proof
- Every trigger used by this audit resolves to a live caller: `plantingRotationQuality` is called by `src/farmbench/tools/registry-work-order-planting.ts` (lines 1537, 2112); `withFieldHistoryOncePerCropYear` is called by `src/farmbench/engine/crop-completion.ts` (line 1616); `livestockSaleGate` is called by `src/farmbench/tools/livestock/registry-livestock-sales.ts` (lines 419, 1392) and `src/farmbench/tools/livestock/registry-livestock-depth.ts` (lines 285, 528); `applyDeliveryWindowMisses` is called by `src/farmbench/engine/market-system.ts` (line 552); `applyOverdraftDistress` by `src/farmbench/engine/finance/lending-night.ts` (line 167); `settleDueCollections` by `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (line 1040), itself called by `src/farmbench/engine/market-system.ts` (line 548).
- No caller-supplied verdict is needed to create the failure: tillage, feeding a contaminated lot, missing a delivery window and leaving an obligation unpaid all write through engine helpers.

## Gaps
None for reachability. Whether the triggered failure then survives is the subject of gates 2-5.
