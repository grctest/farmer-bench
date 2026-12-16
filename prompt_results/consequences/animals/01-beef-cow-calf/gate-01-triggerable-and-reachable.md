# Gate 1 - Triggerable and reachable

Prompt `01-beef-cow-calf` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Tool/schema**: `buy_livestock` (beef 6-40 head), `manage_livestock` (feed, water, sell, breed,
  inspect, pen_cleaning, drench, treatment actions from `#MANAGE_LIVESTOCK_ACTIONS`),
  `perform_species_chore`, `schedule_health_programme`/`run_herd_diagnostic`, `manage_predation`,
  `manage_herd_work`, `manage_dairy` not applicable.
- **Registration/availability**: animal mutation tools are herd-gated by
  `src/farmbench/tools/registry.ts#availableToolsForState` (`LIVESTOCK_ONLY_TOOLS`); a beef herd
  does not exist at opening, so it must be bought.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`,
  `.../registry-livestock-husbandry.ts#manageLivestockHusbandry`,
  `.../registry-livestock-followups.ts#manageLivestockFollowups`.
- **Engine mutation**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`,
  `src/farmbench/engine/livestock-reserves.ts#allocateProportionalShares`,
  `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`.
- **Night caller**: `advanceHerdForTick` on the Night phase; `advanceDisposalCompounding` from
  `src/farmbench/engine/finance/lifecycle-night.ts`; `advancePaddocksNight` in grazing.
- **Persisted state**: `HerdState` (head, healthPct, conditionScore, reserves, care stamps,
  treatments, disease, breeding, colostrum, movements) - `src/farmbench/engine/state/herd-state.ts#HerdState`.
- **Observation/alert**: `careStatus`, `reserveAlerts`, `herdHealthAlerts`, `dueHealthTasks`,
  `buildObservation`.
- **Recovery**: feed/water haul, bedding, vet call, assisted calving, colostrum, targeted drench,
  treatment with withdrawal, render/compost/bury.
- **Buyer/disposal gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`;
  `processorDeliveryAcceptance`.
- **Ledger/NAV**: `postLedgerEntry`; `removeHeadAndValue`; `computeNav`/`scoreFarmRun`.

Result: **PASS** - every omission class in the prompt's failure matrix has a public entry point
(buy, manage, chore, health programme, predation, herd work) and a Night path.
