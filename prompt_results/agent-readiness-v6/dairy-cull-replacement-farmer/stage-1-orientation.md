# Stage 1 — Orientation

**Gate verdict: Fully functional** (source-verified). An agent can ground itself on a fully-stocked herd before any turnover decision.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `get_herd_status` is a provider-visible livestock read, phase `*`, paginated (25 rows) | source-verified | `tools/registry/foundation.ts#PLACEHOLDER_TOOLS` entry `get_herd_status` (order 130, name at line 137); `tools/registry/foundation.ts#foundationToolEntries` maps placeholders through `invokeE2`; `lat.md/tool-plumbing.md` "Time and foundation" |
| Herd status exposes condition, weight, BCS trend, housing occupancy/capacity, withdrawal, standstill, SCC thresholds | source-verified | `foundation.ts:140-141` description; herd projection `foundation.ts:450-513` (`healthPct`, `conditionScore`, `avgWeightKg`, `housing.capacityHead`/`occupancyHead`, `withdrawal`, `standstill`, replacement, `bcsTrend`) |
| `get_genetics` exposes replacement due/rate and a ledger page | source-verified | `tools/livestock/registry-livestock-depth.ts#getGeneticsStatus` (line 911), returns `replacementRate`, `replacementTargetHead`, `replacementDue` (lines 988-990) |
| `get_observation` carries a cull slice with class, lateness and engine read quote | source-verified | `engine/observe.ts#SalesCullObservation` (line 2267) and `SalesObservation.culls` (line 2320); built by `engine/observe-views.ts#buildSalesObservationSlices` (`cullClassForHerd` at line 1555, `cullPriceCurve` at 1570) |
| `get_processor_queue` exposes remaining daily slot capacity, phase `*` | source-verified | `tools/registry/markets.ts#get_processor_queue` (order 74.1, line 2086) → `tools/livestock/registry-livestock-depth.ts#manageProcessorQueue` (line 98) → `engine/livestock-processing.ts#processorCapacityForState` |
| Empty stalls / capacity visible (not a hidden cap) | source-verified | `foundation.ts:501` `capacityHead` plus `engine/livestock-constants.ts#HERD_HOUSING_CAPS` (dairy 40, beef 40, feedlot 60, sheep 80, swine 100, layer 1500, broiler 2500, dog 4); duplicate buy-side map `HERD_CAPACITY_CAPS` at `tools/livestock/registry-livestock-sales.ts:1636` |
| Registry exposes exactly one entry per tool; duplicates throw at load | source-verified | `tools/registry.ts#TOOL_BY_NAME` construction throws `duplicate tool name in registry` (line 912) |

## Complete trace

- **Public tools / schema.** `get_herd_status` (`herd_id`, `detail: herd|cohort|individual`, `cursor`, `limit`); `get_genetics` (optional `herdId`, bounded `cullRate`/`mortalityRate`/`growthRate` 0..1, `cursor`, `limit`); `get_observation` (farm read, sales slice capped by `SALES_SLICE_LIMIT`); `get_processor_queue` (queue with `remainingToday`).
- **Registration / availability.** All four are `phase '*'` or livestock reads; `get_herd_status` and `get_genetics` gated by `hasDomain(state,'livestock')` in `availableToolsForState` (`registry.ts:1054`) and their own `available`/`prerequisite`; `get_processor_queue` ungated read.
- **Handler and engine read.** `foundation.ts` projects `invokeE2` readers; `getGeneticsStatus` calls `replacementTargetForHerd` (line 955); `manageProcessorQueue` calls `processorDeliverySlots`/`processorCapacityForState`.
- **Scheduler / Night caller.** None for reads; the underlying fertility/dairy state they report is settled by `engine/livestock-tick.ts#advanceHerdForTick` (`advanceHerdGestation` line 783, `dairyTankTick` line 1544, `updateLivestock` line 1613).
- **Persisted state / invariants.** `HerdState` seam (`engine/state/herd-state.ts`), genetics ledger capped at `GENETICS_LEDGER_CAP` 400, movement page cap `HERD_MOVEMENT_CAP` 256; guarded by `engine/state/invariants.ts#assertStateInvariants` and `engine/state/invariants-livestock.ts#assertLivestock`.
- **Observation / alert.** `buildObservation` publishes `HerdObservation` + typed `HerdDetailView` (`observe-views.ts#herdDetailView`), withdrawal cause (`herdWithdrawalClocks`), disposal deadlines (`SalesObservation.disposal`).
- **Ledger / NAV.** Reads only; `get_nav_breakdown`/`computeNav` expose herd value (`engine/scoring.ts#computeNav`, `zone-observability.ts#livestockNavValueCents`).
- **Exact source symbols.** `foundation.ts#get_herd_status`, `registry-livestock-depth.ts#getGeneticsStatus`, `observe.ts#SalesCullObservation`, `markets.ts#get_processor_queue`.

**Gates:** Exposed ✓, Reachable ✓, Executed ✓ (live readers), Effective ✓ (state disclosed), Observable ✓, Settled/durable ✓ (read-only), Repeatable ✓.

No open finding originates in this stage. See F6 (stage 5) for a rejection-hint parity note that touches observation generally.
