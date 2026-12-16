# Gate 1 - Triggerable and reachable

Prompt `04-layer-hens-and-eggs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/schema**: `manage_poultry` (`registerPoultryCycle`, light, molt, hatch, place),
  `perform_species_chore` (`collect_eggs`, `check_brooder`, `manage_litter`,
  `mortality_pickup`), `register_species_detail`, `manage_livestock`, `sell_product`,
  `report_disease`, `manage_predation`.
- **Availability**: poultry tools are herd/domain gated by
  `src/farmbench/tools/registry.ts#availableToolsForState`; the opening flock exists.
- **Handler**: `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`,
  `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`.
- **Engine**: `src/farmbench/engine/poultry.ts#advanceLayerProgramNight`,
  `#layerProductionFactor`; `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`,
  `#floorEggNightPatch`.
- **Night caller**: both on the Night phase.
- **Persisted**: flock head/age, batches, photoperiod/molt, shellQualityPct, litterConditionPct,
  productUnits, floor-egg seams, disease/quarantine, egg lots.
- **Observation**: `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus`,
  `domainObservationAlerts`, `buildObservation`.
- **Recovery**: feed/water, chores, collection, thinning, treatment/vaccination, standstill,
  depopulation with indemnity.
- **Buyer/disposal gate**: `livestockSaleGate`, `sellLivestockProduct`, `send_to_processing`.
- **Ledger/NAV**: `postLedgerEntry`, `removeHeadAndValue`, `computeNav`.

Result: **PASS**.
