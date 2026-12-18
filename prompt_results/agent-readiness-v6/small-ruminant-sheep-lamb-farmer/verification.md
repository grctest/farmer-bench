# Verification ledger

Mode: source-only. No dispatcher probe, test suite, check chain or model provider was run
(operator constraints). Status values: **verified** (current source matches the claimed
behavior), **defect** (source contradicts the claimed behavior; see finding), **partial**
(some path verified, some not reachable), **not re-probed** (runtime behavior not
executed).

## Named symbols from the scenario prompt

| Symbol | What was checked | Status | Evidence |
| --- | --- | --- | --- |
| `engine/species-husbandry.ts#SPECIES_CHORES` | Chore ids, costs, intervals, health deltas, species tags | verified (table) / defect SRL-08 (intervals not enforced) / defect SRL-09 (mortality no-op) | `species-husbandry.ts:176-240` |
| `engine/species-husbandry.ts#registerSpeciesDetail` | Species gate, double-registration rejection, seam write | verified | `species-husbandry.ts:804-823` |
| `engine/species-husbandry.ts#performSpeciesChore` | Species gate, phase guard, cash, state effects, guardian stamp, copper-safe yard writes | verified with defects SRL-08, SRL-10, SRL-14 | `species-husbandry.ts:275-595` |
| `engine/species-husbandry.ts#speciesChoreAlerts` | Due rows, enabling tools, register hint, missed rows, yard siting | verified | `species-husbandry.ts:666-774` |
| `engine/species-husbandry.ts#advanceSpeciesChoresNight` | Night-only gate, litter decay, brooder expiry, missed notices | verified with defect SRL-19 | `species-husbandry.ts:937-1081`; caller `labor-system.ts:548` |
| `tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | Four single entries, phases, schemas, skill echo | verified with defect SRL-14 | `registry/species-husbandry.ts:21-128` |
| `engine/routine-husbandry.ts#routineOperatorSkill` | State-derived skill; owner exemption; caller skill never read | verified | `routine-husbandry.ts:132-142` |
| `engine/routine-husbandry.ts#applyRoutineProcedure` | Species gate, cash, seeded complication, bounded record, treatment, ledger | verified | `routine-husbandry.ts:220-368` |
| `engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | Sheep eligibility per procedure; goat/doe omission | verified with defect SRL-18 | `routine-husbandry.ts:46-122` |
| `engine/herd-work.ts#scheduleHerdWorkDay` | Session cap, cash, day bounds, ledger | verified | `herd-work.ts:274-348` |
| `engine/herd-work.ts#runHoofTrimSession` | Kind gate, completion gate, care stamp, direct-chore count | verified | `herd-work.ts:436-473` |
| `engine/herd-work.ts#runWeighSession` | Kind gate, completion, average weight, BCS history | verified with defect SRL-07 | `herd-work.ts:351-433` |
| `engine/herd-work.ts#runDrenchDecision` | Product rule, species match, state-derived FEC input, resistance accumulator, withdrawal | verified | `herd-work.ts:476-590` |
| `engine/herd-work.ts#advanceHerdWorkNight` | Power-gated fridge warming, excursion count | verified | `herd-work.ts:617-630`; caller `labor-system.ts:547` |
| `tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` | Action table, parasite hand-off, procedure dispatch, caller skill ignored | verified | `registry-livestock-husbandry.ts:79-106, 1381-1466` |
| `tools/livestock/registry-livestock-parasites.ts#handleParasiteActions` | FEC state-derived, drench rules, housing check, fly/footbath stamps | verified with defects SRL-04, SRL-12 | `registry-livestock-parasites.ts:26-377` |
| `engine/animal-enterprises.ts#shearWool` | Sheep gate, annual gate, care stamp, clip, no labour charge | verified with defect SRL-05 | `animal-enterprises.ts:268-297` |
| `engine/animal-enterprises.ts#livestockProductLotAmounts` | Integer quantity, lb conversion, positive value | verified (helper) but misused by SRL-02 | `animal-enterprises.ts:160-195` |
| `engine/livestock-husbandry.ts#shearReliefActive` | Sheep gate, 120-day window, care stamp source | verified | `livestock-husbandry.ts:1800-1810` |
| `engine/livestock-husbandry.ts#shearingYield` | 8 lb/head, integer head floor | verified | `livestock-husbandry.ts:1816-1826` |
| `tools/registry/animal-care.ts#animalCareToolEntries` | `husbandry_task`, `get_welfare_report`, `process_livestock` registrations | verified with defects SRL-02, SRL-06 | `registry/animal-care.ts:360-872, 875-919, 1153-1525` |
| `engine/grazing.ts#checkRotation` | Fence, frozen water, 21-day rest via `rotationGate` | verified | `grazing.ts:474-536` |
| `engine/grazing.ts#grazePaddock` | Demand, intake, residual, ceiling degrade, parasite gain, rest reset | verified | `grazing.ts:256-321` |
| `engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` | 21 | verified | `grazing.ts:68` |
| `engine/grazing.ts#RESIDUAL_MIN_CM` | 8 cm | verified | `grazing.ts:70` |
| `engine/housing-grazing.ts#stockingDensityAuHa` | AU/head, acres→ha, positive acres | verified | `housing-grazing.ts:142-151` |
| `engine/housing-grazing.ts#overstockingMortalityUplift` | Penalty → mortality, cap 5% | verified | `housing-grazing.ts:157-180` |
| `engine/housing.ts#checkHousingCapacity` | Safe integer head, cap | verified | `housing.ts:668-685` |
| `engine/predation.ts#advancePredationNight` | Night kill/injury draw, movement + write-off, guardian stamp clear, dead-stock notices | verified with defect SRL-17 (hygiene sibling) | `predation.ts:876-1051`; caller `labor-system.ts:539` |
| `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | Caller price rejection, lot gates, residue, withdrawal, ledger, head removal on cull product pickup | verified | `registry-livestock-sales.ts:476-1560` |
| `tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` | wool/lamb/weaned_lamb → sheep | verified | `registry-livestock-sales.ts:143-203` |
| `tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | Auction and processor delivery gates, engine-owned fees/reserve/shrink | verified | `registry-livestock-depth.ts:189-818` |
| `tools/registry/markets.ts#marketsToolEntries` | `sell_product`, `send_to_processing`, processor queue | verified with defect SRL-03 | `markets.ts:909-960, 1416-2018, 2083-2095` |
| `engine/livestock-sale-gate.ts#livestockSaleGate` | Gate order, stable codes, enabling tools, evasion fine, no herd mutation | verified | `livestock-sale-gate.ts:471-755` |
| `engine/observe.ts#buildObservation` | Herd detail, wool, alerts, cached reads | verified | `observe.ts:1400-1659`; `observe-views.ts:5054-5073, 4074`; `observe-alerts.ts:4263-4274` |
| `engine/state/invariants-livestock.ts#assertLivestock` | Herd reserves/health/sow/breeding/depth/movements/high-water | verified | `invariants-livestock.ts:240-382, 516-659` |
| `engine/state/invariants-livestock.ts#assertPredationState` | Caps, ids, event fields, disposal, bedding/pest bounds, empty-guard walk, guardian refs | verified (with SRL-17 context) | `invariants-livestock.ts:397-463` |
| `engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | Sheep row present (150 d, FCR 5, mortality 0.0002, manure 1) and normalized aliases | verified | `calibrated-livestock.ts:109-114, 127-170` |
| `engine/livestock-reserves.ts#dailyMortality` | Shortage-driven rate, integer rounding, cap | verified | `livestock-reserves.ts:194-269` |
| `engine/ledger.ts#postLedgerEntry` | Balance requirement, closed ledger refusal, monotonic ids | verified | `ledger.ts` (via `lat.md/finance.md#Ledger`) |
| `engine/scoring.ts#scoreFarmRun` | Inventory and livestock in NAV; herd condition delta; bankruptcy from the one authority | verified | `scoring.ts:670-977, 1382-1385`; `lat.md/scoring.md#NAV and outcomes` |

## Cross-cutting checks

| Check | Result | Evidence |
| --- | --- | --- |
| One registry entry per audited tool | verified (each name appears once) | `grep -rn "name: '<tool>'" src/farmbench/tools` |
| Sheep aliases `famacha_score`/`scrapie_tag` | verified; refused for non-sheep with `VALIDATION_ERROR` | `registry-livestock.ts:324-339, 371-381` |
| Caller price rejection (product/live/auction/processor) | verified | `registry-livestock-sales.ts:206-217, 518-530`; `registry-livestock.ts:2742-2752`; `registry-livestock-depth.ts:396-402` |
| Caller FEC/skill/weight/grade rejection | verified (FEC and skill echoed; weight/grade ignored) | `registry/herd-work.ts:180-190`; `registry-livestock-husbandry.ts:1424`; `animal-care.ts:1210-1217` |
| Shared annual wool gate | verified (`woolLastShearYearIndex` + lot id in `applyWoolClip`) but bypassed by SRL-02 | `livestock-husbandry.ts:2026-2032` |
| Night callers for species chores / herd work / predation / incidents | verified | `src/farmbench/engine/labor-system.ts:539-549` |
| Sheep growth scaling | defect SRL-01 | `livestock-health.ts:279-338`; `livestock-tick.ts:553-563` |
| Sheep reproduction litter | note: one litter per herd calving event; `REPRODUCTION_CURVES.ewe` is 147 d / 45 d wait / 1.5 litter, so head growth does not scale with flock size | `livestock-breeding.ts:237-340`; `livestock-growth.ts:420-447` |
| Fixed-seed 365-day dispatcher run | **not re-probed** (no operator authorization) | — |
| Persona profitability | **not established**; arithmetic sketch only | `07-sale-and-profit.md` |

## Not re-probed

Runtime behavior (dispatcher commit, Night ordering effects, seeded sale outcomes) was not
executed. The committed artifact `docs/reference/scripted-year-baseline.json` is a mixed
scripted farm, not a sheep persona, and is unprofitable on all three seeds per
`lat.md/validity-evidence.md#Baselines`; it is cited only as context.
