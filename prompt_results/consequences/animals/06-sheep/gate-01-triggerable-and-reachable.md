# Gate 1 - Triggerable and reachable

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source resolves `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source default `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730.

Evidence: **source-verified** in `src/farmbench/**`; **committed-artifact** for catalog JSON and
`lat.md/**`; **runtime-probed: none**; prior reports **historical**.

## Trace tuple

- **Public tool/action and schema**: `buy_livestock` (species `sheep`, min 8 / cap 80);
  `create_housing` kind `pasture`, `establish_paddock`, `assign_pasture`, `move_herd`,
  `rotate_pasture`, `graze_paddock`, `check_rotation`, `fence_check`, `heat_paddock_water`;
  `manage_livestock` actions `feed`, `water`, `minerals`, `footbath`, `fly_control`,
  `famacha_score`, `call_vet`, `treat`, `breed`, `report_disease`, `standstill_status`,
  `depopulate`, `sell`, `pen_cleaning`, `remediate_pen`, `clean_incident`;
  `register_species_detail`, `perform_species_chore` (`hoof_check`, `parasite_check`),
  `get_species_status`; `assess_copper_risk`, `assess_mineral_status`;
  `manage_predation`; `shear_wool`; `husbandry_task` task `shear`; `sell_product`;
  `process_livestock`; `send_to_processing`; `cull_livestock`.
- **Registration and availability predicate**: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
  hosts them; `#availableToolsForState` filters by phase and state. `sell_product` and
  `send_to_processing` are in `LIVESTOCK_ONLY_TOOLS`, admitted once `hasDomain(state,'livestock')`
  (or value-added inventory for `sell_product`). `manage_predation` is phase `M/A/E` with no
  state predicate. `shear_wool` is phase `M/A/E` in the livestock domain. The pasture and
  chore tools carry no availability predicate beyond phase.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`;
  `src/farmbench/tools/registry/housing.ts` (paddock invokers such as
  `#invokeRotatePasture`, `#invokeGrazePaddock`); `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`;
  `src/farmbench/tools/livestock/registry-livestock-followups.ts` (minerals);
  `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` (copper dry run);
  `src/farmbench/tools/registry/predation.ts#predationToolEntries`;
  `src/farmbench/tools/registry/crop-animal-expansion.ts` (`shear_wool`, order 148).
- **Engine mutation**: `src/farmbench/engine/grazing.ts#grazePaddock`,
  `#restPaddockGrowth`, `#advancePaddocksNight`; `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`,
  `#applyCopperPoisoning`, `#applyNightlyCopperDose`; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`;
  `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip`, `#lamenessScoreForHerd`;
  `src/farmbench/engine/animal-enterprises.ts#shearWool`; `src/farmbench/engine/predation.ts#registerPredation`,
  `#advancePredationNight`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`.
- **Scheduler/Night caller**: `src/farmbench/engine/livestock.ts#updateLivestock` (Night:
  paddock rest/regrowth, bedding, mortality), `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`
  (parasite, lameness, disease, copper dose), `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`,
  `src/farmbench/engine/predation.ts#advancePredationNight`, `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight`.
- **Persisted state**: `HerdState` (head, healthPct, conditionScore, treatments,
  `copperDoseStamps`, `copperAttributionCapped`, `woolLastShearYearIndex`, `speciesDetail`
  check stamps, `mortalityDebt`, `predation.events/controls/guardianHerdIds`,
  `paddockId`, `lastGrazeYearIndex/Day`, `disease`, `quarantineUntilDay`, individuals with
  `withdrawalUntilYearIndex/Day`), `PaddockState` (forage, ceiling, residual, restDays,
  parasiteLoad, fenceOk), and wool inventory lots `WOOL-<year>-<herd>`.
- **Observation/alert**: `src/farmbench/engine/care.ts#careStatus` (via `get_herd_status`),
  `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`,
  `src/farmbench/engine/predation.ts#predationRiskView`, copper band in
  `src/farmbench/engine/observe-alerts.ts` (wool block line 4265, copper block line 4276),
  `PADDOCK_PARASITE_LOAD`/`HERD_ATTRITION`/`HERD_PREVALENCE` notices, and
  `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES`.
- **Recovery action**: rotate/rest, `hoof_check`/`parasite_check`, `dip_footbath`,
  `sheep-mineral` via `manage_livestock action=minerals`, vet/treat, cull, shear, carcass
  disposal, predator controls/guardian assignment, pen remediation.
- **Buyer/disposal gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
  (live and product), `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`,
  `#sheepCarcassGradeForHerd`, `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd`,
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- **Ledger/NAV settlement**: `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries`,
  `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`.
- **Exact source symbol and evidence class**: the symbols above are **source-verified**;
  the `sheep` catalog row and `lat.md/livestock*.md` claims are **committed-artifact**.

## Verdict

**PASS with caveats.**

- Every required sheep case has at least one public entry point: neglect (`feed`/`water`/
  grazing), copper misuse (`minerals` with `mineral-mix`), parasites (grazing +
  `parasite_check`/drench), foot lameness (`dip_footbath`/`hoof_check` plus wet weather
  and density), predation (`manage_predation register` then controls/guardians), disease
  (`advanceHerdDisease` plus quarantine/treat), overstocking (density above 0.85 of 80 and
  births can exceed 80), wool (`shear_wool`/`husbandry_task shear` + `sell_product`), and
  lamb/cull (`process_livestock`/`send_to_processing`/`cull_livestock`).
- Caveats: ordinary fox raids apply only to layer/broiler
  (`src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid` restricts at line 46), so
  a ranging sheep flock has no predator consequence unless the agent registers with
  `manage_predation` (F10). The scored-lameness input to the cull class is advertised but
  no caller supplies it (F6).
