# Gate 6 - Observable and actionable

Prompt `07-swine` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Status tools**: `get_herd_status`, `get_manure_status`, `get_species_status`, notices,
  observation tail.
- **Engine sources**: `src/farmbench/engine/care.ts#careStatus`;
  `src/farmbench/engine/livestock-ration.ts#herdRationStatus`;
  `src/farmbench/engine/herd-health-programme.ts#dueHealthTasks`;
  `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`;
  `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- **Disclosure**: due feed/water, pen cleaning, ration gap, disease, quarantine, cold-wet piglets,
  manure/field risk, enabling tool.
- **Caveat**: pen-cleaning overdue reason is feedlot-only; manure handling is swine-covered.

Result: **PASS with caveat**.
