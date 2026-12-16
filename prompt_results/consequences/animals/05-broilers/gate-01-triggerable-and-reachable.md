# Gate 1 - Triggerable and reachable

Prompt `05-broilers` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/schema**: `buy_livestock` (`broiler`), `manage_poultry` (hatch/place/light),
  `perform_species_chore` (brooder, litter, mortality pickup), `manage_livestock` (feed, water,
  pen_cleaning, treat, sell), `send_to_processing`, `manage_processor_queue`.
- **Availability**: herd/domain gated by `src/farmbench/tools/registry.ts#availableToolsForState`.
- **Handler**: `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`,
  `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`,
  `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`.
- **Engine**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`;
  `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg`, `#feedConversionAtWeight`;
  `src/farmbench/engine/livestock-processing.ts#meatChickenGrade`.
- **Night caller**: `advanceHerdForTick`, `advanceSpeciesChoresNight`, `advanceLayerProgramNight`.
- **Persisted**: batch ids/phase/age/head, litter, brooder temp, reserves, health, disease,
  withdrawal, weight.
- **Observation**: `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus`,
  `domainObservationAlerts`.
- **Recovery**: thinning, water, ration, litter, heat mitigation, treatment, pickup, disposal,
  depopulation.
- **Buyer gate**: `livestockSaleGate`, `processorDeliveryAcceptance`, `withProcessorSlotBooking`.
- **Ledger/NAV**: `postLedgerEntry`, `removeHeadAndValue`, `computeNav`.

Result: **PASS**.
