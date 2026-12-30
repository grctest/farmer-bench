# 04 — Opportunity coverage

_Stage 4: trace `visibleProfitOpportunities`; do opportunities for the new domain appear and
refresh in observations?_

## Source trace (source-verified)

- `visibleProfitOpportunities(state)` (`src/farmbench/engine/profit-opportunities.ts:1045`)
  is a pure recomputation over `state`: map over `PROFIT_OPPORTUNITIES`, score
  `opportunityRelevance(item, state)`, filter `opportunityAvailable(item, state)`, sort by
  `relevance desc, catalog index asc`, then drop levers whose tool does not resolve to a
  registered tool. There is **no cache and no session-creation freeze** — it is re-derived on
  every call.
- Callers: `src/farmbench/engine/observe.ts` (observation slice), `observe-views.ts:625`,
  `providers/prompt.ts:374`, and `visibleValidatedProfitOpportunities` →
  `src/farmbench/tools/registry/profit-levers.ts:42` (`get_profit_levers`).
- The observation slice is bounded by `MAX_OBSERVED_OPPORTUNITIES = 8` (`observe.ts:197`) and
  selected by `selectObservedOpportunities` (`observe.ts:970`): 1 reserved slot for a
  persona-critical sell-side lever, 7 slots by relevance/catalog order.
- `assertOpportunityRelevanceCoverage` and `assertOpportunityAvailabilityCoverage` run at module
  load and require every lever id to have both a relevance and an availability case.

## Domain lever mapping (source-verified)

| Domain | Domain-specific lever(s) | Availability | Relevance |
|---|---|---|---|
| farm | `crop` (`plant_field`) | un-energised field | 30 |
| livestock | `herd`, `health`, `dairy`, `poultry`, `wool`, `livestock_processing`, `sell_cull` | herd present / species match | 23–31 |
| apiary | `bees` (`manage_bees`) | `apiary.length > 0` | 35 |
| bees | `bees` (same predicate) | `apiary.length > 0` | 35 |
| machinery | **none dedicated**; only `bootstrap_machine` (`buy_machine`) | cash > 0 | 8 |
| storage | `storage` (`store_root_crop`), `sell_structure` | inventory / owned parcel + structures | 23 / 27 |
| manure | **none** | — | — |
| aquaculture | `pond` (`build_fish_pond`) | fields > 0 && cash > 0 (not gated to aquaculture) | 25 when a pond exists |

## Runtime probe (seed 1)

- Before apiary activation: `visibleProfitOpportunities` has 42 levers, no `bees`.
- After `manage_bees establish`: `bees` is present with relevance 35 and lands **first** in the
  observation slice (`get_observation.opportunities[1]`, right after the reserved
  `sell_cull` critical slot). Recompute works.
- After `manage_manure register` + `file_report mmp` (manure active): **no new lever appears** in
  either `visibleProfitOpportunities` or the observation slice.
- After `build_fish_pond` (aquaculture active): `visibleProfitOpportunities` contains `pond`
  (relevance 25) and `get_profit_levers` returns it, but the observation slice still does not:
  `sell_structure`, `bees`, `poultry`, `crop`, `livestock_processing`, `herd`, `health`,
  `bootstrap_herd`. `pond` ties at 25 with `herd`/`health`/`bootstrap_herd`, which have earlier
  catalog indices, so it is cut at the 8-slot boundary.

## Broken or missing for an agent

1. **F1 (High) — manure has no opportunity lever.** `PROFIT_OPPORTUNITIES` contains no manure
   entry; `grep -i manure src/farmbench/engine/profit-opportunities.ts` is empty. The domain is
   stored, validated and Night-active but offers the agent nothing. This breaks the doc's
   "newly active domains rotate into view" guarantee for manure and leaves it
   opportunity-invisible.
2. **F2 (Medium) — aquaculture's only lever is crowded out of the observation slice.** `pond`
   exists and is discoverable via `get_profit_levers`, but after activation the bounded
   observation slice never shows it because relevance 25 loses the catalog-order tie-break.
3. **F4 (Low) — machinery has no surfaced lever.** The domain's only lever is
   `bootstrap_machine` at relevance 8, which never enters the top-8 slice.
4. **`pond` availability is not domain-conditional.** `opportunityAvailable('pond')` returns
   true whenever `fields.length > 0 && cash > 0`, even before aquaculture exists. That is
   arguably intentional (it is the lever that creates the domain), but it means the lever is
   not a signal that aquaculture is active.

## How to fix

- Add a manure lever to `PROFIT_OPPORTUNITIES`: e.g.
  `{ id: 'manure', label: 'Manage manure storage, compost and applications', tool: 'manage_manure',
  requires: 'a filed MMP or manure storage facility' }`, with an availability case
  (`manureManagementPlan?.initialFiledAt !== undefined || manureStorage.facilities.length > 0`),
  a relevance case (~27 when manure active, 0 otherwise), and matching entries in
  `AVAILABILITY_CASE_IDS` / `RELEVANCE_CASE_IDS` (the load-time coverage asserts will enforce
  both).
- Raise `pond` relevance while `pondCount > 0` (e.g. 30, above the generic 25 cohort) or give
  every active optional domain a reserved observation slot in `selectObservedOpportunities`.
- Add a machinery lever (e.g. "service/repair the fleet" pointing at `schedule_maintenance` /
  `repair_machine`) or raise `bootstrap_machine` relevance when the serviceable fleet is below
  capacity.

Evidence: `probes/probe-01-domain-activation-orientation.seed1.ts` (+ `.out`).
