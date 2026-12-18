# Stage 2 - Housing and siting: best and worst

**Verdict: partially functional.** Best practice (warm brooder -> clean pen) is reachable, but the paid brooder chore writes a temperature that the brooder assessor treats as cold, and hatchery placement can exceed the species cap when a structure is bound. Findings: **BR-01 (High), BR-02 (High), BR-05 (Medium)**.

Run identity as in `README.md`; no run was executed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `buy_livestock` accepts `housing: confined/range` and `housingId`; `manage_livestock action=microclimate` sets `brooderTempC`, `creepZoneWarmed`, `predatorProofed`, `airflowHours`; `perform_species_chore` runs `check_brooder`/`manage_litter`; housing tools create pens. |
| Reachable | pass | Housing structures are creatable and the broiler barn exists in the catalog; species-detail chores are enabled by `register_species_detail` or by the first chore. |
| Executed | pass | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` reads `brooderTempC`, bedding and bunk state every tick; `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` decays litter and expires brooder stamps. |
| Effective | partial | The brooder penalty does bite, but it bites a *correctly managed* flock: `check_brooder` writes `max(20, 33 - min(10, age))` while `assessBrooder` wants `max(24, 33 - floor(age/7)*3)`, so the chore is cold from about day 6 (BR-01). The 2,500 cap is not enforced by `placeChicks` when `housingId` is set (BR-02). |
| Observable | partial | Capacity is published by `get_herd_status`/housing tools and microclimate results return the fee and the stamped values; brooder temperature is visible only as a herd field, with no before/after warning that the chore value is below target. |
| Settled | pass | Housing fees, chore fees and bedding draws post through the ledger; dead birds write down herd value. |
| Repeatable | partial | A second placement into a bound pen can exceed the cap, and a fully sold herd loses the pen/hatchery record with it. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `buy_livestock` (`housing`, `housingId`, `facilityId`); `manage_livestock` actions `microclimate`, `shelter`; `perform_species_chore`; `register_species_detail` | source-verified | Housing args are bounded; microclimate requires at least one of `brooderTempC`/`creepZoneWarmed`/`predatorProofed`/`airflowHours`. |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified | Housing/livestock tools gate on the livestock domain; `buy_livestock` has no prerequisite. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`microclimateLivestock`), `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `src/farmbench/engine/poultry.ts#placeChicks` | source-verified | Microclimate accepts 20-45 C and charges 3,000c for a brooder change; `check_brooder` charges 900c and stamps a temperature; `placeChicks` checks housing capacity first and the species cap only when no housing is bound. |
| Engine mutation | `brooderTempC`, `speciesDetail.litterConditionPct`, `predation.beddingConditionPct`, `ventilationAirflowHours`, herd head | source-verified | `herdDiscipline` converts brooder state to health penalty and head loss. |
| Scheduler/Night caller | livestock tick (slot 32) then labor Night passes (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `advanceSpeciesChoresNight`) | source-verified | Livestock runs before labor, so the placement-derived age wins at end of Night. |
| Persisted state/invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState`, `#assertHousingInvariants` | source-verified | Batch kinds/phases bounded; a placed broiler batch requires a herd age stamp; housing occupancy cannot exceed the structure. There is no species-cap invariant. |
| Observation | `get_herd_status`, `speciesChoreAlerts`, `welfare.band`, `issues` (`overstocked`, `stale bedding`, `crowded bunk`) | source-verified | Space score falls to 0 above the species cap; bank atmosphere is not reachable (BR-05). |
| Ledger/NAV | `postLedgerEntry` for microclimate/chore/bedding; `livestockWriteOffEntries` for deaths | source-verified | Fees are real; bedding is drawn farm-wide from `straw-bedding` inventory. |

## Findings

- **BR-01 (High)** - brooder chore stamps a cold temperature and applies 2% of the whole flock as mortality.
- **BR-02 (High)** - hatchery placement bypasses `HERD_HOUSING_CAPS` when `housingId` is bound (the broiler barn advertises 120,000 head).
- **BR-05 (Medium)** - the ammonia consequence is unreachable at legal density and the litter chore writes a different seam than ammonia reads.

## Notes

- "Best" housing is reachable as: buy ranged/confined pen -> register species detail -> microclimate at 30+ C for the first week -> clean pen with bunk and trough. But because of BR-01 a diligent agent is punished for the brooder chore, so the mechanically best action is to *avoid* `check_brooder` and set the temperature with `microclimate` instead - an inversion of the documented best practice.
- "Worst" housing is reachable: a cold brooder (`brooderTempC 20`), a pen above the species cap via the hatchery, range housing exposed to the `fox_raid` event through `src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid`.
- Not re-probed: live housing capacity or brooder outcomes.
