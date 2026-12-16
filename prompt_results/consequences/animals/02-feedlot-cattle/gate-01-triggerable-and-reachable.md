# Gate 1 - Triggerable and reachable

Prompt `02-feedlot-cattle` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Tool/schema**: `buy_livestock` (`feedlot`, 0-60 head), `manage_livestock`
  (`#MANAGE_LIVESTOCK_ACTIONS`: feed, water, pen_cleaning, drench, treat, inspect, sell,
  processor_queue, trim), `perform_species_chore`, `schedule_health_programme`,
  `run_herd_diagnostic`, `manage_processor_queue`.
- **Registration/availability**: herd-gated by
  `src/farmbench/tools/registry.ts#availableToolsForState`; `feedlot` is not seeded at opening.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`,
  `.../registry-livestock-depth.ts#manageProcessorQueue`.
- **Engine mutation**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`;
  `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `#assessBunkSpace`, `#sizeWater`;
  `src/farmbench/engine/livestock-husbandry.ts#penConditionBand`.
- **Night caller**: `advanceHerdForTick`; `advancePredationNight`; `advanceSpeciesChoresNight`.
- **Persisted state**: `HerdState` (feedLot components, pen condition, bedding, health, disease,
  treatments, avgWeightKg, manureKg).
- **Observation/alert**: `careStatus` (including `pen_cleaning_due` for feedlot),
  `reserveAlerts`, `dueHealthTasks`, `processorDeliveryAcceptance` reasons,
  `buildObservation`.
- **Recovery**: correct ration, restore water, thin pen, remove manure, mitigate heat, treat with
  withdrawal, quarantine, dispose.
- **Buyer/disposal gate**: `livestockSaleGate`, `processorDeliveryAcceptance`,
  `withProcessorSlotBooking`.
- **Ledger/NAV**: `postLedgerEntry`, `removeHeadAndValue`, `computeNav`.

Result: **PASS**.
