# Gate 6 - Observable and actionable

Prompt `10-fish-pond` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Status tools**: `get_fish_pond_status` (`fishPondStatus`), notices, observation tail.
- **Engine sources**: `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` and
  `#advanceAquacultureNight` notices, each naming its enabling tool:
  `POND_WATER_SHORTAGE` (water wait), `POND_OXYGEN_ALERT` (`aerate_fish_pond`),
  `POND_DISEASE_ALERT` (`treat_fish_pond`), `POND_MORTALITY`,
  `POND_HEALTH_ALERT`, `POND_CARE_DUE` (`manage_fish_pond`), `POND_HARVEST_READY`
  (`harvest_fish_pond`).
- **Disclosure**: pond id, delivered vs demand litres, oxygen/disease percentages, growth days,
  days past maturity and late-harvest mortality estimate.
- **Gap**: no fire notice for ponds (FP-03).

Result: **PASS with caveat**.
