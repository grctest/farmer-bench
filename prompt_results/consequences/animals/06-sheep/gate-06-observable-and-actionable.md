# Gate 6 - Observable and actionable

Prompt `06-sheep` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Status tools**: `get_herd_status`, `get_species_status`, `get_predation_status`,
  `assess_copper_risk`, `get_inventory`, observation tail.
- **Engine sources**: `src/farmbench/engine/care.ts#careStatus`;
  `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`;
  `src/farmbench/engine/predation.ts#predationRiskView`, `#predationAlerts`;
  `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- **Disclosure**: due grazing, parasite/hoof chores, copper risk, poor condition, predation,
  quarantine, overdue shear (design), enabling tool.
- **Caveat**: pen-cleaning overdue is feedlot-only.

Result: **PASS with caveat**.
