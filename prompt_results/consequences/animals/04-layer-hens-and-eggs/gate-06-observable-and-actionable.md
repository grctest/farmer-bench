# Gate 6 - Observable and actionable

Prompt `04-layer-hens-and-eggs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Status tools**: `get_herd_status`, `get_species_status`, `get_inventory`, `get_notices`,
  observation tail.
- **Engine sources**: `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`;
  `src/farmbench/engine/poultry.ts#poultryAlerts`, `#poultryNextActions`;
  `src/farmbench/engine/care.ts#careStatus`;
  `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`.
- **Disclosure**: missed chore, days overdue, floor-egg degradation, contamination, standstill.
- **Enabling tools**: `perform_species_chore`, `manage_poultry`, `sell_product`.
- **Caveat**: pen-cleaning overdue remains feedlot-only.

Result: **PASS with caveat**.
