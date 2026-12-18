# Gate 7 - Recoverable at real cost

Prompt `05-broilers` | Run identity as `README.md`. Evidence: **source-verified**; no runtime probe.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `manage_livestock` `feed`, `water` (`fill/test/treat/thaw/repair`), `microclimate`, `treat`, `pen_cleaning`, `clean_incident`, `remediate_pen`, `depopulate`; `perform_species_chore`; `manage_predation hygiene/dispose`; `manage_animal_care husbandry_task=dispose`, `euthanasia`; `manage_herd_work` |
| Registration/availability predicate | Livestock domain; `M/A/E` phases; qualified operator for chores |
| Handler | `registry-livestock*.ts`; `registry/species-husbandry.ts`; `registry/predation.ts`; `registry/animal-care.ts` |
| Engine mutation | Health recovery `+0.25`/tick when no penalty and not starved (`src/farmbench/engine/livestock.ts#updateLivestock`); chores `+healthDelta`; litter `+20`; treatment records; incident cleanup; disposal task |
| Scheduler/Night caller | Night pass applies remaining penalties after the paid action; `disposalCompoundingNight` stops once a `dispose` task pairs the death ordinals |
| Persisted state | `care.recentTasks`, `speciesDetail.lastChore*`, `treatments`, `incident.history`, `predation.disposalMethod`, `waterQuality`, ledger |
| Observation/alert | Alerts resolve when the underlying stamp is refreshed; missed-chore and care notices stop repeating for the same day |
| Recovery action | All listed above |
| Buyer/disposal gate | Withdrawal/quarantine blocks until the persisted clock lapses; disposal gate clears on a paired `dispose` task |
| Ledger/NAV settlement | Costs post once: chores (labour/cash), water treatment/repair (utilities/repairs), treatment (veterinary), incident cleanup (repairs, once-key `herd-incident-clean:<herd>:<kind>:<year>:<day>:<phase>`), disposal (veterinary). `removeHeadAndValue` + write-off keep NAV aligned |
| Exact source symbol | `src/farmbench/engine/care.ts#recordCareTask`, `#careTaskClaimedThisTick`; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`; `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`; `src/farmbench/tools/livestock/registry-livestock.ts#cleanIncidentLivestock`, `#remediatePenLivestock` |
| Evidence class | source-verified |

Costs and once-only guards:

- Chores: brooder `900c`, litter `1,400c`, mortality pickup `1,200c`, each once per phase/day by the `lastChoreId/day/phase` guard.
- Water: fill free but capped at one day's need; treatment `max(1,200c, 12c/head)`; thaw `1,800c/h`; system repair `max(25,000c, basis*gain/100)`.
- Microclimate: brooder `3,000c`, airflow `4,000c`, creep `2,000c`, proofing `5,000c` - charged only when the value changes.
- Treatment: vet-script-gated for restricted products; withdrawal recorded; precision can extend withdrawal 1.5x on overdose.
- Disposal: `render 1,800c`, `compost 400c`, `bury 600c` (`manage_predation`), or renderer `5,000c` / compost `1,500c` (`manage_animal_care`).
- Depopulation: 50% indemnity of removed value only under a reportable standstill, zero if an evasion marker exists.

Defects: the brooder chore can lower health (BR-01); `mortality_pickup` charges but records no `dispose` task, so the compounding clock continues (BR-09).

Result: **PASS with caveats** (BR-01, BR-09).
