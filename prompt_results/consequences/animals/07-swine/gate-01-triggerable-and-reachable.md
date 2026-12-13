# Gate 1 — Triggerable and reachable

**Verdict: pass for the herd chains, one advertised tool unreachable (source-verified).**

## Trace tuples

| Case | Public tool/action and schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state | Observation/alert | Recovery action | Buyer/disposal gate | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Buy finisher/sow | `buy_livestock` (`speciesId` alias, `headCount`, optional `sows`) | species resolves to `swine`; 0–100 head; sows clamped 0–8 | `registry-livestock-sales.ts#buyLivestock` (:1982, :2211) | herd row, `sowHead`, starter feed/water | none | `HerdState` | `get_herd_status` | sell/cull | arrival standstill | purchase debit/cash credit | `MAX_SOW_HEAD` in `livestock-constants.ts` | source-verified |
| Feed / water / ration | `manage_livestock action:feed\|water` | live herd; feed lot components from inventory | `registry-livestock.ts` feed handler | `feedLot.components`, `feedQuality`, `feedReserveKg/Value`, `bunkCmPerHead`, phase, ration-switch stamp | daily tick consumes reserve and pasture | feed seams | `RATION_INCOMPLETE`, bunk notices, `HERD_HUNGER_THIRST` | correct ration, refill | withdrawal on treated feed | feed expense/inventory | `livestock-ration.ts#evaluateRation`, `#assessBunkSpace` | source-verified |
| Pen cleaning | `manage_livestock action:pen_cleaning`, `husbandry_task task=clean\|bedding` | live herd; fee | `registry-livestock.ts` husbandry action | bedding care stamp, health `+0.5` | `penCleaningDueDays` is **feedlot-only** (`care.ts`:352) | care ledger | no swine pen-cleaning alert | clean by hand | none | 1200c repairs/cash | `care.ts#PEN_CLEANING_INTERVAL_DAYS`, `#penCleaningDueDays` | source-verified |
| Sow breeding/farrowing | `manage_livestock action:breed`, `schedule_sync_protocol`, `transfer_embryo` | breedable sow, open, condition, cash | `livestock-breeding.ts`, `advanced-reproduction.ts` | `breeding.status/daysBred`, `litterAccumulator`, head, `lastFarrowing*` | `advanceHerdGestation` Night | breeding seam | rebreeding overdue notice | breed/rebreeed, vet | cull outlet | fees | `livestock-breeding.ts#advanceHerdGestation` (:241) | source-verified |
| Piglet care | `manage_livestock action:feed`, creep bedding; `wean` follow-up | newborn window ≤7 d; `creepZoneWarmed` seam | tick `herdDiscipline` | `assessCreepZone` head loss, `assessColdWetNewborn` head loss/health | daily Night tick | `newbornHead`, `colostrum`, health | newborn/cold notices | warm creep, colostrum, bedding | grade on health | feed/bedding cost | `livestock-husbandry.ts#herdDiscipline` | source-verified |
| Manure | `manage_manure` work orders, `penManureZoneSpread` via field work, storage | manure facility built; field zones; compliance | `manure-storage.ts`, `crop-zone-commit.ts#applyPenManureZoneSpread` (:1301) | herd `manureKg`, storage kg, field `manureKgHa` | Night manure handling charge (swine 1c/head/day, `livestock-tick.ts`:1672) | herd/storage/field | MMP deadlines, violation notices | spread legally, store, file MMP | winter-ban/setback warnings | labor expense/cash; fines | `grazing.ts#penManureZoneSpread`; `compliance.ts#sweepMmpDeadlines` | source-verified |
| Species chores | `register_species_detail`, `perform_species_chore` | `detailKindFor('swine')` returns `null` → `WRONG_SPECIES` before the `mortality_pickup` exemption | `species-husbandry.ts#performSpeciesChore` (:275-292) | none for swine | `advanceSpeciesChoresNight` skips unregistered kinds | none | no swine chore alerts | `husbandry_task task=dispose` instead | none | disposal fee | `species-husbandry.ts#detailKindFor` (:265) | source-verified (gap) |
| Disease | `manage_livestock action:treat\|vaccinate`, health programme | live herd, cash, skill | `livestock-disease.ts`, `herd-health-programme.ts` | `disease`, `vaccinations`, `clinicalSick` | `advanceHerdDisease`; neighbour pressure | disease seam | quarantine/clinical codes, `HERD_PREVALENCE` | vet, quarantine | sale gate refuses | vet cost/cash | `livestock-disease.ts#neighbourIntroductionMultiplier` (:413) | source-verified |
| Sale/cull/process | `sell_product`, auction, `processor_delivery`, `cull_livestock`, `send_to_processing` | live head, welfare floor, withdrawal/quarantine/standstill | `registry-livestock-depth.ts`, `markets.ts`, `animal-care.ts` | head/value removed, movement | none | movement rows | gate codes | inspect/certificate/treat | all share `livestockSaleGate` | sale margin + book value exit | `livestock-processing.ts#swineCarcassGradeForHerd` (:382) | source-verified |

## Gaps

- `mortality_pickup` is declared `species:'any'` (`species-husbandry.ts#SPECIES_CHORES`)
  yet swine is rejected before the exemption. Deadstock disposal is still reachable
  through `husbandry_task task=dispose`.
- No swine fire/spill path beyond the generic herd incident seam
  (`species-husbandry.ts#registerHerdIncident` includes `swine`), which damages herd
  health/condition/feed, not the barn or manure facility.
