# Reachable — discovery and the processor interaction

Covers the **Reachable** gate and section-3 **stage 2 (Discovery and interaction)**. Evidence
class: `source-verified`; no runtime probe was performed.

## Reachability chain

At the standard opening (`buildStartingState`) the farm owns a 60-head `layer` herd `H-001`, so
`activeDomains` includes `livestock`. In every interactive phase (`M/A/E`) `availableToolsForState`
therefore admits `send_to_processing`, `sell_product`, `manage_livestock`, and in every phase
admits the read tools `get_processor_queue`, `get_reputation`, `get_market_standing`, `get_standing`
and `get_herd_status`. No hidden prerequisite (certification, cash, machine, work order) is checked
before `send_to_processing` other than the handler's own sale gates.

## Evidence matrix

| Check | Result | Anchor / symbol | Evidence class |
|---|---|---|---|
| Phase/domain predicate | `send_to_processing` is `phase: 'M/A/E'`, `domain: 'markets'`, in `LIVESTOCK_ONLY_TOOLS` so it requires `hasDomain(state,'livestock')`; standard opening satisfies it | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/engine/active-domains.ts#activeDomains` | source-verified |
| Opening herd | `H-001` layer, 60 head, day 1; `activeDomains` returns `['farm','livestock',...]` | `src/farmbench/engine/scenario.ts#LIVESTOCK`, `#buildStartingState` | source-verified |
| Discovery in observation | `buildObservation` publishes `reputation` (all seeded counterparties, including `processor` score/band), `sales.buyerStanding` (row per counterparty), and `sales.buyerTerms` (`processorStandingKey`, `processorPriceMultiplier`, `processorTermsMultiplier`, `processorReputationScore`, `processorDeliveryStanding`) | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | source-verified |
| Discovery in status tools | `get_reputation` returns the full sorted reputation graph (base `processor` included) and per-id lookup; `get_standing` returns `reputation` + `community`; `get_herd_status` publishes next processor pickup (`processorPickupDue`, `processorPickupRisk`, miss probability); `get_processor_queue` publishes slot plan | `src/farmbench/tools/registry/community.ts#get_reputation`; `src/farmbench/tools/registry/observe.ts#get_standing`; `src/farmbench/tools/registry/foundation.ts`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue` | source-verified |
| Interaction initiation | `send_to_processing` requires a positive integer `headCount` (alias `head`) and either `herdId` or a species with an eligible herd; default pickup day is `state.clock.day + 14` (lag scaled by terms multiplier); the handler resolves the first eligible herd when `herdId` is omitted | `src/farmbench/tools/registry/markets.ts` (`send_to_processing`) | source-verified |
| Alternative outlets | `sell_product` with `channel: processor` or `schedulePickup: true` books a `kind:'processing'` pickup; `manage_livestock action: processor_delivery` is a handler branch but is **not** in the published `MANAGE_LIVESTOCK_ACTIONS` list | `src/farmbench/tools/livestock/registry-livestock-sales.ts`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`; `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` | source-verified |
| Discovery defect | `sales.buyerTerms.enablingTool` and `sales.buyerStanding[].enablingTool` both say `get_market_standing`, which returns only `marketSalePaths.counterpartyStanding` (delivery standing), not reputation score/band/multipliers; `get_processor_queue` omits processor standing | `src/farmbench/engine/observe-views.ts` (buyerTerms/buyerStanding); `src/farmbench/tools/registry/market-channels.ts#get_market_standing` | source-verified |
| Key discoverability | Observation advertises `processorStandingKey: 'processor:prairie_processing'`, but that key is not in `state.reputation.counterparties`; `get_reputation('processor:prairie_processing')` returns 50. Only `get_reputation()`/`get_reputation('processor')` expose the real base score | `src/farmbench/engine/observe-views.ts`; `src/farmbench/tools/registry/community.ts#get_reputation`; `src/farmbench/engine/reputation.ts#resolveProcessorReputationKey` | source-verified |

## Trace

1. `buildObservation` -> `buildObservationTail` -> `buildSalesObservationSlices` (observed).
   `state.reputation.counterparties` is seeded at opening, so `counterparties.length > 0` and
   `sales.buyerStanding`/`sales.buyerTerms` are present on day 1.
2. `get_reputation` with no id iterates `reputationReport(state)` (which includes `processor`);
   with `counterpartyId: 'processor'` it returns `{ id, score, band, ... }`.
3. `get_standing` returns `reputation: reputationReport(state)` and `community`.
4. `send_to_processing` is dispatchable in `M/A/E` as long as the livestock domain is active; it
   does not require cash or inventory beyond the herd and does not require a work order.

## Status

- **Reachable: pass for the base path**, with discovery friction: the observation's
  `enablingTool` misdirects to `get_market_standing`, and the advertised per-processor key returns
  neutral standing. Findings **PR-M1** and **PR-M2**.
- Non-destructive reachability observed by source: the handler returns specific codes
  (`VALIDATION_ERROR`, `UNKNOWN_HERD`, `INSUFFICIENT_INVENTORY`, `NO_DELIVERY_SLOT`) before any
  head or ledger mutation (see [05-observable-recoverable.md](05-observable-recoverable.md)).

