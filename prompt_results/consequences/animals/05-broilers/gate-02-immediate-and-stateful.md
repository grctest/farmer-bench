# Gate 2 - Immediate and stateful

The first material effect of an omission must change persisted broiler state, not a
transient projection.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `manage_livestock` feed/water/treat/microclimate; `perform_species_chore`; `buy_livestock`; Night tick |
| Registration/availability predicate | Broiler herd exists; species detail registered for chores |
| Handler | `advanceHerdForTick` on the live tick; `performSpeciesChore`; `advanceSpeciesChoresNight` |
| Engine mutation | `herdDiscipline` returns `{headLost, healthPenalty, mortalityRate, gainMultiplier, yieldMultiplier}`; `settleMortality` writes `tickMortalityDebt`, head loss; `advanceHerdDisease` writes `disease`, `withinHerdPrevalencePct`; `advanceSpeciesChoresNight` writes `speciesDetail.litterConditionPct` and `healthPct` |
| Scheduler/Night caller | `createLivestockSystem`; `runNightDomainPasses` |
| Persisted state | `head`, `healthPct`, `disease`, `treatments`, `speciesDetail`, `poultryCycle`, `tickMortalityDebt`, movement rows |
| Observation/alert | Immediate notices (`HUSBANDRY_DISCIPLINE`, `HERD_INFECTION`, `HERD_PREVALENCE`, `FOX_RAID`, `WATER_AVAILABILITY_LOW`), then observation alerts |
| Recovery action | feed/water/treat/litter/brooder/microclimate |
| Buyer/disposal gate | Not yet - this gate ends at the persisted mutation |
| Ledger/NAV settlement | Feed consumed posts `feed`/`inventory`; care posts `labor`/`cash`; mortality writes down herd value via the tick's value write-down |
| Exact source symbol | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (:944-953, :1544-1565); `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Evidence class | source-verified |

## Assessment

**Pass.** First effects are persisted: `brooderTempC`-driven head loss and health
penalty (`livestock-husbandry.ts:459-468`), litter decay and health debit
(`species-husbandry.ts:951-977`), disease severity/quarantine/prevalence, water and
feed sufficiency, and integer mortality debt. The brooder temperature written by the
chore is itself a persisted trigger (H2), and the stale top-level field survives
expiry (M3).
