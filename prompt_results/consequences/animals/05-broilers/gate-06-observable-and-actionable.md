# Gate 6 - Observable and actionable

Prompt `05-broilers` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Status tools**: `get_herd_status`, `get_species_status`, `get_notices`, observation tail,
  processor queue status.
- **Engine sources**: `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus`,
  `domainObservationAlerts`, `processorDeliveryAcceptance` reasons, `processorCapacityGate`.
- **Disclosure**: cause, severity, batch/pen id, deadline (slot day, market age), enabling tool.
- **Caveat**: no broiler-specific fire alert.

Result: **PASS with caveat**.
