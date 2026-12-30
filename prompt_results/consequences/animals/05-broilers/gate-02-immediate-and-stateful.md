# Gate 2 — Immediate and stateful

**Verdict: PASS.** Each trigger writes persisted state on the tick it is applied.

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action + schema | `manage_livestock action=feed` (`components`, `bunkCmPerHead`, `transitionDays`), `action=water`, `action=treat`, `action=microclimate` (`brooderTempC`, `airflowHours`, `creepZoneWarmed`, `predatorProofed`), `action=shelter` (`shelterKind`), `action=depopulate`; `perform_species_chore` (`check_brooder`, `manage_litter`, `mortality_pickup`); `buy_livestock`; `send_to_processing`; `manage_poultry action=place` |
| Registration / availability predicate | Same as Gate 1; `herdUnderManagement` gates the non-heat discipline block; heat intake is always live for `tMaxC >= 32` |
| Handler | `manageLivestock` → `manageLivestockHusbandry` / follow-ups; `performSpeciesChore`; `advanceHerdForTick` |
| Engine mutation | e.g. feed: `herd.feedLot.components`, `feedReserveKg`; water: `waterReserveL`; treat: `herd.treatments[]` + withdrawal ticks; microclimate: `herd.brooderTempC`, `ventilationAirflowHours`; shelter: `herd.shelterKind`; litter chore: `speciesDetail.litterConditionPct`; brooder chore: `herd.brooderTempC`; herding: `head` |
| Scheduler / Night caller | `runNightDomainPasses` → `advanceSpeciesChoresNight` (litter −2/night, health −2 if `< 40`), `advanceHerdIncidentsNight`; `advanceHerdForTick` → `herdDiscipline` / `thermalReserveForHerd` |
| Persisted state | `HerdState.feedLot`, `feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `healthPct`, `conditionScore`, `daysSinceBirth`, `avgWeightKg`, `speciesDetail`, `incident`, `disease`, `treatments`, `poultryCycle` |
| Observation / alert | `speciesChoreAlerts` (`SPECIES_CHORE_MISSED` notice from `advanceSpeciesChoresNight`), `herdDetailView` (`litter`, `brooder`), `domainObservationAlerts` heat window |
| Recovery action | Paid chores (`perform_species_chore`), `clean_incident`, `treat`, `water`, `feed` |
| Buyer / disposal gate | Not on the immediate leg; applied by `livestockSaleGate` / `processorDeliveryAcceptance` on exit |
| Ledger / NAV settlement | Immediate cash debit in chore/treatment/cleanup handlers; NAV recomputed from `herd.valueCents`, `inventory`, ledger |
| Exact source symbol | `herdDiscipline` (`livestock-husbandry.ts`), `advanceSpeciesChoresNight` (`species-husbandry.ts`), `assessBrooder` (`livestock-ration.ts`), `heatIntakeFactor`/`heatFactorForHerd` (`livestock-ration.ts`), `herdSufficiency` (`livestock-tick-helpers.ts`), `settleMortality` (`livestock-tick-helpers.ts`), `applyHerdIncidentTick` (`species-husbandry.ts`), `conditionDrift`/`dailyMortality` (`livestock-reserves.ts`) |
| Evidence class | source-verified |

## Notes

- The first persisted mutation for heat is `thermalFactor` applied to
  `effectiveDiscipline.gainMultiplier` / `yieldMultiplier` and to `thermalHealthPenalty`
  / `thermalMortality` in `thermalReserveForHerd` — not just a notice.
- The first persisted mutation for a missed phase is the `gainMultiplier *= 0.6` and
  `HUSBANDRY_DISCIPLINE` notice recorded through `feedLot.components` (state, never the
  caller's phase label).
- For an unmanaged broiler (no care ledger, no `feedLot`, no `brooderTempC`),
  `herdDiscipline` returns the `quiet` path but still carries `heatFactor`, so heat is
  never silently skipped. The ammonia block (and the brooder `assessBrooder` block) are
  inside the managed branch; see F-01 for the ammonia seam.
- `advanceSpeciesChoresNight` decays litter even for an unregistered flock only when a
  `speciesDetail` exists; a fresh broiler herd has none until `register_species_detail`
  or a chore writes one.
