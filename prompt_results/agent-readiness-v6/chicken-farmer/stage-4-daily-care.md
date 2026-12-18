# Stage 4 - Daily care

**Verdict: Partially functional**

Every care route is exposed and mutates persisted truth, and costs post once through the ledger. But the species-chore route bypasses the phase crew-hour and herd-chore capacity gates that `manage_livestock` and `husbandry_task` enforce (CHK-09), the paid `collect_eggs` chore is dominated by the free `manage_livestock action=collect` (CHK-17), and the paid water test accepts caller-forged quality and heater values (CHK-11).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `manage_livestock` is one registration, phase `M/A/E`, permissive schema, with `feed/water/collect` in its advertised action set | source-verified | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (order 81); `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`; `MANAGE_LIVESTOCK_ACTIONS` (line 3597) |
| `manage_water` is a wrapper that re-invokes `manage_livestock` with `action: 'water'` | source-verified | `livestock.ts` (order 81.2, lines 181-199) |
| Feed draws an inventory lot, charges no cash, credits feed reserve and stamps the ration seam; ration completeness is enforced unless the agent opts into the haircut | source-verified | `#feedLivestock` (`evaluateRation`, `allowIncompleteRation`) |
| Water fill requires a working water source and is capped at current-day need (1.5x in drought); test charges the published fee and persists `waterQuality` | source-verified | `#waterLivestock`, `src/farmbench/engine/water-operations.ts#waterSystemStatus`, `src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage` |
| Water `test` reads `nitratePpm`, `salinityPpt` and `heated` from caller input | source-verified (defect) | `#waterLivestock` (lines 2178-2181) |
| `collect` for layers draws accrued egg units, respects the Night breakage deduction, books an `egg`-unit lot at catalog value, and clears floor-egg state | source-verified | `#collectLivestock` (lines 1194-1251, 1865-1872, 1996-2011); `src/farmbench/engine/species-husbandry.ts#collectableFloorEggUnits` |
| `perform_species_chore` is one registration, phase `M/A/E`, with `SPECIES_CHORES` costs/intervals: brooder 900c/7d, litter 1,400c/14d, eggs 700c/1d | source-verified | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` |
| Species chores charge a flat labour ledger entry but do not record operator hours or call `recordDirectHerdChore` | source-verified (defect) | `#performSpeciesChore` (lines 553-569); `recordDirectHerdChore` is called only from `registry-livestock.ts` and `herd-work.ts` |
| `husbandry_task` binds operator skill and phase crew hours before charging | source-verified | `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (order 90, lines 443-525) |
| `manage_predation` is one registration, phase `M/A/E`, with `register/install/assign_guardian/dispose/risk/hygiene/status` | source-verified | `src/farmbench/tools/registry/predation.ts#predationToolEntries` |
| Predation Night pass decays bedding, drifts pests, draws bounded kill/injury events, posts death write-offs and raises dead-stock notices | source-verified | `src/farmbench/engine/predation.ts#advancePredationNight`; live caller `labor-system.ts#runNightDomainPasses` (line 539) |
| Predator controls are priced 35,000/8,000/18,000/10,000c with permit only for trapping | source-verified | `src/farmbench/engine/predation.ts#PREDATOR_CONTROLS` |
| Predation seam invariants bound events at 24, controls at 8, valid predator/control ids, bounded bedding/pests, no walk stamp on an empty herd | source-verified | `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` |

## Trace

| Route | Handler / engine mutation | Persisted state | Observation / ledger |
|---|---|---|---|
| `manage_livestock action=feed` | `#feedLivestock`: debits kg from one or more lots, credits `feedReserveKg/feedReserveValueCents`, stamps `feedLot`; may stamp a material-vector exposure; direct-chore allowance via `recordDirectHerdChore` | herd reserve, `feedQuality`, `feedLot`, material-vector markers | `RESERVE_ALERT`/care alerts; no cash moves (inventory was purchased earlier) |
| `manage_livestock action=water` | `#waterLivestock` (fill/test/treat/thaw/repair): fill credits the reserve up to need; test/treat/thaw/repair post fees to `professional_fees`/`utilities` | `waterReserveL`, `waterQuality` | Ledger debit expense / credit cash |
| `manage_water` | wrapper -> `manageLivestock({...args, action:'water'})` | same as water | same |
| `manage_livestock action=collect` | `#collectLivestock`: draws `productUnits`, books an inventory lot (`unit: egg` for eggs), posts `inventory` debit / `livestock_sales` credit | `productUnits`, `productUnitsByProductId`, floor-egg seams, `inventory` | Lot is saleable via `sell_product`; revenue is recognized at collection and costed at sale |
| `perform_species_chore chore=check_brooder` | `#performSpeciesChore`: stamps `brooderTempC` (33 - min(10, age), floor 20) and last-check day | `speciesDetail` | Night expires the stamp after 7 days and penalizes out-of-band temps |
| `perform_species_chore chore=manage_litter` | raises litter by 20 (cap 100), records `bedding` care | `speciesDetail`, `care.recentTasks` | Night decays 2/night and docks health below 40% |
| `perform_species_chore chore=collect_eggs` | draws `min(floor(units/12), floor(layingHead*0.08))` dozens into an egg lot, clears floor-egg state, stamps the day | `productUnits`, `speciesDetail`, `inventory` | Charged 700c to labour/cash |
| `husbandry_task task=bedding/clean/inspect` | `recordCareTask`, crew-hour gate, health credit, bedding/clean stamps | `care.recentTasks`, `care.lastBedding*`, `care.lastInspection*` | Health delta; wage ledger for bound hands |
| `manage_predation action=register` | `registerPredation`: seeds `{events: [], controls: [], beddingConditionPct: 90, pestCount: 4}` | `HerdState.predation` | Status lists the herd |
| `manage_predation action=install` | `installPredatorControl`: charges control cost, appends a control record | `predation.controls` | Ledger debit repairs / credit cash |
| `manage_predation action=hygiene` | `checkBarnHygiene`: charges 1,200c + bedding + clean costs, records two care tasks, resets bedding to 95 and pests from the seed | `predation.beddingConditionPct/pestCount/lastHygieneDay`, `care` | `PREDATION`/hygiene alerts |
| `manage_predation action=dispose` | `chooseDisposalMethod`: charges the method cost, records one `dispose` care task | `predation.disposalMethod`, `care.recentTasks` | Dead-stock countdown clears one carcass |
| `manage_predation action=status` | Read-only projection plus `predationAlerts`; every alert's `enablingTool` is overwritten to `manage_predation` | none | none |

## Capacity accounting

- `manage_livestock` care actions go through `recordDirectHerdChore`: the first 8 chores per herd per phase are included, each extra one posts `herdChoreOvertimeCostCents` (`src/farmbench/engine/herd-work.ts#recordDirectHerdChore`, `HERD_CHORE_PHASE_CAP = 8`).
- `husbandman_task` checks the bound worker's shift cap and the phase's remaining crew hours (`animal-care.ts`, lines 443-525).
- `perform_species_chore` does neither: it posts `profile.costCents` to `labor`/`cash` and records only a per-chore-per-phase stamp. Three poultry chores can be run every phase with no capacity reservation.
- `assign_task` (scheduler) publishes the herd-chore cap and overtime rate, so the omitted path is an inconsistency, not a missing publication.

## Findings touching this stage

- **CHK-09 (Medium)** - species chores bypass crew-hour and herd-chore capacity.
- **CHK-11 (Medium)** - water test persists caller-supplied quality/heater values.
- **CHK-12 (Medium)** - duplicate poultry alerts; several alerts lack an `enablingTool`.
- **CHK-17 (Medium)** - `collect_eggs` chore is dominated by the free `manage_livestock action=collect`.
- **CHK-18 (Low)** - `manage_predation action=dispose` charges even when no disposal record can be added.
