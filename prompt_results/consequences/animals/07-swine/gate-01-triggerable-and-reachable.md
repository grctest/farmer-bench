# Gate 1 - Triggerable and reachable

Prompt `07-swine` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/schema**: `buy_livestock` (`swine`, aliases normalized), `manage_livestock` (feed, water,
  breed, treat, pen_cleaning, remove_manure, sell, inspect), `perform_species_chore`,
  `schedule_health_programme`, `apply_manure`/manure storage tools, `send_to_processing`,
  `manage_processor_queue`.
- **Availability**: herd/domain gated (`src/farmbench/tools/registry.ts#availableToolsForState`).
- **Handler**: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`.
- **Engine**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`;
  `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`;
  `src/farmbench/engine/livestock-ration.ts#assessBunkSpace`, `#assessCreepZone`,
  `#assessColdWetNewborn`.
- **Night caller**: `advanceHerdForTick`; `advancePaddocksNight`; compliance sweep.
- **Persisted**: HerdState (head, sows, health, condition, ration stamp, treatments, disease,
  manure kg), manure storage, piglet records.
- **Observation**: `careStatus`, `herdRationStatus`, disease and sale-gate codes.
- **Recovery**: thin pen, repair water/feed, correct ration, vet, cleanup, cull/depopulate.
- **Buyer gate**: `livestockSaleGate`, `processorDeliveryAcceptance`.
- **Ledger/NAV**: `postLedgerEntry`, `computeNav`.

Result: **PASS**.
