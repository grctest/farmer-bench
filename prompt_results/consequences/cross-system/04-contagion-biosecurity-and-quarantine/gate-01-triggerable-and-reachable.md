# Gate 01 — Triggerable and reachable

## Verdict

**Partial** — `source-verified`. Natural Night infection, contaminated-material exposure, movement evasion (HPAI avian only), reported reportable standstill and manual purchased-herd quarantine are reachable through public tools and Night paths. Two gaps: `buy_livestock` never seeds a sick animal, and the `livestock_disease` event is not persisted as a disease episode.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `manage_livestock` (actions `movement`, `report_disease`, `standstill_status`, `depopulate`, `feed`, `treat`, `quarantine` via `quarantine_herd`, `manage_feed_safety`); `buy_livestock`; `quarantine_herd`; `manage_bees`; `husbandry_task`; `collect_waste`; `send_to_processing`; `cull_livestock`; `process_livestock`; `run_residue_test`. Schemas are the registered `inputSchema` on `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`, and the registry entries in `src/farmbench/tools/registry/*.ts`. |
| Registration and availability predicate | `livestockToolEntries` registers `manage_livestock`, `buy_livestock`, `quarantine_herd`; `available: (state) => state.livestock.length > 0`; phases `M/A/E` for write actions and `*` for reads. `quarantine_herd` at `src/farmbench/tools/livestock/livestock.ts:201`. |
| Handler | `movementFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:145`); `reportDiseaseFollowup` (`:397`); `depopulateFollowup` (`:556`); `treatLivestock` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1004`); `quarantineHerd` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1819`); `buyLivestock` (`:1943`). |
| Engine mutation | Infection: `advanceHerdDisease` (`src/farmbench/engine/livestock-disease.ts:220`) called from `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:1142`). Material vector: `resolveMaterialVectorExposure` (`src/farmbench/engine/livestock-movements.ts:552`) + `transferMaterialVectorExposure` (`:648`). Movement: `issueMovementCertificate` (`src/farmbench/engine/livestock-movements.ts:258`). Reportable: `orderStandstill` (`src/farmbench/engine/livestock-reportable.ts:275`) + `recordDiseaseControlZone` (`:163`). Quarantine: `quarantineHerd` writes `quarantineUntilDay`. |
| Scheduler / Night caller | `src/farmbench/engine/livestock.ts#createLivestockSystem` runs `advanceHerdForTick` every tick; Night path calls `advanceHerdDisease`, `resolveMaterialVectorExposure`, `advanceDiseaseControlZonesNight` (`src/farmbench/engine/livestock-reportable.ts:205`). `livestock_disease` event is read at `src/farmbench/engine/livestock.ts:417`. |
| Persisted state | `HerdState.disease` (`HerdDiseaseState`, `src/farmbench/engine/state/herd-care-state.ts:76`); `quarantineUntilDay`; `materialVectorEpisodeIds`; `extendedSystems.diseaseControlZones`; `healthEpisodes`; `treatments`; `inventory[].lotHoldUntilTick`; `apiary[].honeyWithdrawalUntilTick`. |
| Observation / alert | `herdDecisionProjection` (`src/farmbench/engine/observe-alerts.ts:4979`) publishes `saleGate`, `withdrawal`, `standstill`, `outbreak`; `enterpriseAlerts` (`:2139`) publishes `herd:{id}:attrition_risk` and `hpai:{id}:report`; `domainObservationAlerts` (`:3418`) publishes withdrawal and standstill alerts. |
| Recovery action | `manage_livestock action:treat`, `report_disease`, `standstill_status`, `depopulate`; `quarantine_herd`; `husbandry_task action:dispose`; `manage_bees`. |
| Buyer / disposal gate | `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:494`) and `lotConsumptionBlock` (`src/farmbench/engine/food-safety.ts:928`). |
| Ledger / NAV settlement | `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); `computeNav` (`src/farmbench/engine/scoring.ts`); `removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:140`). |
| Exact source symbols | `advanceHerdDisease`, `orderStandstill`, `recordDiseaseControlZone`, `issueMovementCertificate`, `arrivalStandstill`, `quarantineHerd`, `advanceHerdForTick`. |
| Evidence class | `source-verified` |

## Reachable triggers checked

- **Natural disease** — `advanceHerdDisease` draws `annualRisk = 0.02` per herd-year (housing/density/vaccination/programme multipliers) and writes `HerdDiseaseState` on a hit (`src/farmbench/engine/livestock-disease.ts:322-400`).
- **Poultry HPAI** — `poultryHpaiDrawEnabled: true` is passed unconditionally from `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:1172`), with `POULTRY_HPAI_ANNUAL_RISK = 0.001`.
- **Reportable order** — `report_disease` accepts reportable pathogens; `high_path_ai` requires a persisted disease record or an approved evidence artifact bound to the herd (`reportDiseaseFollowup` lines ~420-445).
- **Material vector** — `manage_livestock action=feed` calls `transferMaterialVectorExposure` on a hazardous, damp, spoiled, copper-mismatched or contaminated persisted lot (`src/farmbench/tools/livestock/registry-livestock.ts:1010-1040`); Night also detects exposure at `src/farmbench/engine/livestock-tick.ts:1985`.
- **Movement** — `manage_livestock action=movement` issues a state-derived certificate; `unreported: true` evasion is accepted only for `high_path_ai` on an avian flock (`issueMovementCertificate` lines 303-363).
- **Bought-in quarantine** — `quarantine_herd` writes `quarantineUntilDay` clamped to `MAX_BOUGHT_HERD_QUARANTINE_DAYS = 90` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1816-1851`).

## Gaps

1. **No sick-animal purchase path.** `buyLivestock` never sets `disease` or a health hold; a purchase only writes a `purchase` movement that starts the 6-day `arrivalStandstill`. The prompt's "Bought-in infection" matrix row cannot start through the public purchase tool.
2. **Event outbreak not persisted.** `diseasePenalties` (`src/farmbench/engine/livestock-tick-helpers.ts:82`) reacts to the `livestock_disease` event with `diseaseHealthPenalty`/`diseaseMortality`, but `advanceHerdForTick` does not write `herd.disease`, `HealthEpisodeState` or a quarantine for that path.
3. **HPAI doc mismatch.** `lat.md/livestock-systems.md:111` states there is no natural poultry HPAI draw under `standard`; the tick passes `poultryHpaiDrawEnabled: true` unconditionally.

