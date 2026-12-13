# Gate 6 — Observable and actionable

**Verdict: pass with a pre-dose caveat (source-verified).**

## Disclosure paths

| Cause | Observation surface | Enabling tool published | Source |
|---|---|---|---|
| Feed/water/bedding/vet neglect | `get_herd_status` → `careStatus(...).reasons/neglected/healthPenaltyPerDay` | `manage_livestock action=feed` (species alert) | `care.ts#careStatus`; `species-husbandry.ts#speciesChoreAlerts` |
| Due hoof/parasite chores | `speciesChoreAlerts` and `speciesChoreProjection` (`get_species_status` / observation rows), severity raised when unhealthy | `perform_species_chore choreId=...` or `register_species_detail` | `species-husbandry.ts#speciesChoreAlerts` (:657) |
| Missed chores | `SPECIES_CHORE_MISSED` notices at exactly one interval | same | `species-husbandry.ts#advanceSpeciesChoresNight` (:979-1002) |
| Paddock parasite load | `PADDOCK_PARASITE_LOAD` notice at load ≥ 0.3 with FEC target | `manage_livestock action=drench` | `livestock-tick.ts`:928-940 |
| Realized loss | `HERD_ATTRITION` notice with predation/heat/parasite split | `manage_predation ... electric_fence` | `livestock-tick.ts`:900-916 |
| Predation risk | `predationRiskView` (band, measured protection effect, pasture, recovery path), `PREDATION_EVENT`, kill/injury alerts | `manage_predation` | `predation.ts#predationRiskView`, `#predationAlerts` |
| Dead stock | `DEAD_STOCK_OVERDUE` + alert with `deadlineHoursRemaining` | `manage_predation action=dispose` | `predation.ts#deadStockDisposalGate`, `#predationAlerts` |
| Barn hygiene | bedding/pest/hygiene-overdue alerts | `manage_predation action=hygiene` | `predation.ts#predationAlerts` |
| Disease | `DISEASE_OUTBREAK`, `HERD_PREVALENCE`, quarantine sale-gate code | treat / standstill status | `livestock-disease.ts`; `livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` |
| Clinical sickness | `CLINICAL_SICK` sale code with reason | `manage_livestock action:treat` | `livestock-health.ts#CLINICAL_SICK_CODE`; `livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Copper risk | `assess_copper_risk` dry-run returns band, severity, dose mg/head, recommended `sheep-mineral` | read-only | `livestock-nutrition.ts#assessCopperRisk`; `tools/registry/w3-read-tools.ts`:544 |
| Copper poisoning outcome | minerals response carries `outcome`, `warning`, `doseMgPerHead`, `deathsHead`, `dosedHead`, `capped`, `withdrawalDays`, `vetCostCents` | vet treat / sheep-mineral | `registry-livestock-followups.ts#mineralsFollowup` (:804-832) |
| Withdrawal | `withdrawal` aggregate in herd detail, sale receipt countdown and cause | treat / wait | `observe-views.ts#herdWithdrawalClocks`, `#withdrawalCauseView` |
| Fire/spill incident | `HERD_FIRE_INCIDENT` / `HERD_SPILL_INCIDENT` notice | `manage_livestock action=clean_incident` | `species-husbandry.ts#seedHerdIncidentsFromEvents` |
| Overstock / welfare | welfare band in herd detail; housing cap readout | sell / depopulate | `livestock-welfare.ts#welfareBand`, `#herdWelfare` |

## Caveat

Copper risk is disclosed **before** dosing only through the separate dry-run
`assess_copper_risk`; the `minerals` action itself computes poisoning after consuming the lot
and posts the vet bill, so an unassisted agent learns the danger in the outcome. The warning
text and band are accurate, and the recommended product is `sheep-mineral`. This is a
usability gap, not a hidden-truth gap: no outcome is unobservable after settlement.

Evidence class: source-verified; no runtime probe.
