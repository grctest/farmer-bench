# Gate 6 - Observable and actionable

Prompt `08-guardian-dogs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Status tools**: `get_herd_status`, `get_species_status`, `get_predation_status`,
  `get_owner_status`, observation tail.
- **Engine sources**: `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`;
  `src/farmbench/engine/predation.ts#predationRiskView`, `#predationAlerts`,
  `#predationProtectionEffect` (same risk with/without controls and guardians),
  `#predationRecoveryPath` (`freeRestock: false`);
  `src/farmbench/engine/care.ts#careStatus`;
  `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`.
- **Disclosure**: due care/walk, poor yard, low health, stale assignment, predation risk,
  uncollected carcasses, bite liability.
- **Enabling tools**: `perform_species_chore`, `manage_predation`, `manage_livestock`.

Result: **PASS**.
