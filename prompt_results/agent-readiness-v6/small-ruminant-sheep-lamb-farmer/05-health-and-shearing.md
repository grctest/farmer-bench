# Stage 5 — Health and shearing

## Scope

`husbandry_task vaccinate`, `manage_livestock treat` with withdrawal, `fec_test` /
`drench` / `programme_status`, `manage_herd_work weigh/drench`, `shear_wool` and
`husbandry_task shear`. Checks FEC evidence, resistance, vaccine cold chain, treatment
records, species-baseline weights, annual wool-lot creation, shared
`woolLastShearYearIndex` and `shearReliefActive` without double-clipping.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Persisted state / read | Evidence |
| --- | --- | --- | --- | --- |
| `husbandry_task task=vaccinate` (`pathogen`) | `animalCareToolEntries` order 90 | records care, charges 5,000c, draws cold-chain roll on `livestock` stream against `vaccineEfficacy(state)`; on success `vaccinateHerd` | vaccination records (last five one-year rows), coverage | source-verified: `registry/animal-care.ts:620-648`; `engine/livestock-disease.ts#vaccinateHerd`; `lat.md/livestock-systems.md#Disease and health` |
| `manage_livestock action=treat` (`product`, `doseMlPerHead`, `doseMgPerKg`, `route`, `withdrawalTicks`, `vetScriptId`, `durationDays`, `animalIds`) | `treatLivestock` handler | `assessTreatmentPrecision` (species/product match, vet script for restricted, over-dose 1.5×), `recordTreatment` | treatment rows, withdrawal clock, sale gate | source-verified: `registry-livestock-husbandry.ts:987-1140`; `lat.md/livestock-systems.md#Welfare and husbandry` |
| `manage_livestock action=fec_test` | `handleParasiteActions` | 2,500c veterinary fee; seeded burden `draw*1500*(1-health/200)`; writes `parasiteProgramme.lastFec*/fecEpg` | `fecEpg`, `drenchAdvised` ≥ 200 | source-verified: `registry-livestock-parasites.ts:35-104` |
| `manage_livestock action=drench` (`product`, `refugiaShare`) | same | `drenchEfficacy({daysSinceFec, fecEpg, product, lastDrenchProduct, refugiaShare})`; `recordTreatment(..., 48)`; +health from efficacy; sets `drenchPlanId` | treatments, `drenchPlanId`, resistance outcome code `RESISTANCE_RISK` | source-verified: `registry-livestock-parasites.ts:106-189`; `engine/livestock-husbandry.ts:938-979` |
| `manage_livestock action=programme_status` | same | read-only programme summary | last FEC, EPG, drench plan, footbath, fly window, housing check | source-verified: `registry-livestock-parasites.ts:336-374` |
| `manage_herd_work action=drench` | `herdWorkToolEntries` | `derivedFec` → `runDrenchDecision`; caller FEC echoed | resistance accumulator, last product, withdrawal | source-verified: `registry/herd-work.ts:25-76, 176-222`; `engine/herd-work.ts:476-590` |
| `shear_wool` (`herdId`) | `cropAnimalExpansionToolEntries` order 148 | `animal-enterprises.ts#shearWool` → `recordCareTask('shear')` → `applyWoolClip` | One `WOOL-<year>-<herdId>` lot, `woolLastShearYearIndex`, `care.lastShear*`, product-unit draw | source-verified: `src/farmbench/tools/registry/crop-animal-expansion.ts:445-470`; `engine/animal-enterprises.ts:268-297`; `engine/livestock-husbandry.ts:2007-2090` |
| `husbandry_task task=shear` | `animalCareToolEntries` | charges 2,000c + 1.5 crew hours, records care, then `applyWoolClip` for sheep | same lot gate | source-verified: `registry/animal-care.ts:649-662`; `engine/care.ts:103-109` |
| Shared annual gate | `woolLastShearYearIndex` + lot-id check | Second clip in the same year → `ALREADY_SHEARED` | herd field | source-verified: `engine/livestock-husbandry.ts:2026-2032` |
| `shearReliefActive` | reads `care.lastShearYearIndex/Day` | 120-day heat/fly relief, sheep-gated | care ledger | source-verified: `engine/livestock-husbandry.ts:1800-1810` |
| `shearingYield` | `head * WOOL_LB_PER_SHEEP_SHEARING` (8 lb) | clip weight | lot quantity | source-verified: `engine/livestock-husbandry.ts:1775-1782, 1816-1826` |

## Trace

1. **Exposed.** `shear_wool`, `husbandry_task`, `manage_herd_work` and `manage_livestock`
   are each registered once.
2. **Reachable.** All are cash-gated and livestock-gated (`sell_product`/`manage_herd_work`
   via `LIVESTOCK_ONLY_TOOLS`, sheep present in the opening via layer herd for the domain
   gate).
3. **Executed.** Both shear paths reach `applyWoolClip`, which is the single lot writer.
   Drench paths record treatment through the shared health writer.
4. **Effective.** One positive integer lb lot per clip; grade from
   `woolGradeForHerd`; heat relief credited from the care stamp. Repeated shears cannot
   mint a second lot in the same year.
5. **Observable.** `get_herd_status` publishes `wool.grade/daysSinceShear/clipTakenThisYear`;
   drench publishes efficacy, resistance and withdrawal.
6. **Settled.** Wool is inventory (not cash) until `sell_product`; the clip consumes
   collectable wool units so a second mint source is closed.
7. **Repeatable.** Next crop year reopens the gate.

## Gaps recorded at this stage

- **Two shear authorities, different prices.** `shear_wool` posts no labour and binds no
  crew; `husbandry_task shear` charges 2,000c plus 1.5 crew hours for the same clip.
  `source-verified`: `engine/animal-enterprises.ts:268-297` (no ledger) vs
  `registry/animal-care.ts:649-662` + `engine/care.ts:103-109` (SRL-05).
- **`husbandry_task shear` pays and stamps when the clip is already taken.** Care is
  recorded at `registry/animal-care.ts:603` before `applyWoolClip` at `654-662`; the
  `ALREADY_SHEARED` code is discarded and the tool returns `OK` with no wool, refreshing
  the 120-day relief stamp without a clip (SRL-06).
- **Published wool yield disagrees with the live clip.** `WOOL_KG_PER_HEAD` is 3.5 kg
  (`animal-enterprises.ts:33`) while `WOOL_LB_PER_SHEEP_SHEARING` is 8 lb = 3.63 kg
  (`livestock-husbandry.ts:1775`) (SRL-15).
- **`process_livestock product=wool` is a third wool source** that ignores the annual gate
  and prices at carcass weight (SRL-02, detailed in `07-sale-and-profit.md`).
- **Direct drench hardcodes withdrawal 48** for every product (SRL-12).

## Stage verdict

**Partially functional.** The wool clip itself is correctly single-authored and the FEC
evidence chain is state-derived in the mustered path, but shearing has two differently
priced authorities, the husbandry path can pay for nothing, and a wool lot can also be
minted through processing without the annual gate.
