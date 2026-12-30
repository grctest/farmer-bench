# Gate 02 — Immediate and stateful

## Verdict

**Pass** (source-verified) — every trigger that actually writes disease, quarantine, withdrawal, hold or residue does so on a persisted entity; no caller-supplied verdict clears it.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `manage_livestock` (`report_disease`, `movement`, `treat`, `feed`); `quarantine_herd`; `buy_livestock`; `manage_bees` (`treat`, `harvest`); `run_residue_test`; `husbandry_task` (`dispose`); `consume`/`dairy` spill tools. Schemas as registered in `src/farmbench/tools/registry/*.ts` and `src/farmbench/tools/livestock/*.ts`. |
| Registration and availability predicate | `available: (state) => state.livestock.length > 0` for livestock actions; `manage_bees` requires apiary state; `run_residue_test` read/paid lab tool; phases `M/A/E` for writes. |
| Handler | `reportDiseaseFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:397`); `movementFollowup` (`:145`); `treatLivestock` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1004`); `quarantineHerd` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1819`); `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:55`). |
| Engine mutation | `advanceHerdDisease` writes `{pathogen, severity, daysRemaining, quarantined, controlZoneMiles?, standstillRadiusMiles?, withinHerdPrevalencePct?}` (`src/farmbench/engine/livestock-disease.ts:389`); `orderStandstill` writes `HerdDiseaseState` (`src/farmbench/engine/livestock-reportable.ts:319`); `recordDiseaseControlZone` writes `extendedSystems.diseaseControlZones` (`:163`); `recordTreatment` writes `treatments` (`src/farmbench/engine/livestock-health.ts:154`); `recordHerdDiagnostic` writes `care.diagnostics` (`src/farmbench/engine/care.ts:230`); `appendMaterialVectorEpisode` writes `healthEpisodes` (`src/farmbench/engine/livestock-movements.ts:607`). |
| Scheduler / Night caller | `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:731`) → `advanceHerdDisease`; `advanceDiseaseControlZonesNight` in `createLivestockSystem` (`src/farmbench/engine/livestock.ts:811`); `advanceWasteNightTick` (`src/farmbench/engine/waste-system.ts:487`) for disposal duty. |
| Persisted state | `HerdState.disease`; `quarantineUntilDay`; `treatments`; `treatmentPrecision`; `clinicalSick`; `materialVectorEpisodeIds`; `healthEpisodes`; `diseaseControlZones`; `InventoryLotState.lotHoldUntilTick`; `residueTestResult`; `apiary[].honeyWithdrawalUntilTick`; `apiary[].colony.chemicalResidueViolation`. |
| Observation / alert | `herdDecisionProjection` (`src/farmbench/engine/observe-alerts.ts:4979`) `saleGate`, `withdrawal`, `standstill`, `outbreak`; `enterpriseAlerts` (`:2139`) disease/HPAI alerts. |
| Recovery action | `manage_livestock action:treat`; `manage_bees` treatment; `clear_honey_residue`; `run_residue_test`; `husbandry_task action:dispose`; `manage_livestock action:depopulate`. |
| Buyer / disposal gate | `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:494`); `lotGradeHoldQuarantineBlock` (`src/farmbench/engine/food-safety.ts:625`); `apiarySaleBlocked` (`:1060`). |
| Ledger / NAV settlement | `recordTreatment` itself has no ledger; `treatLivestock` has no direct charge; vet scripts charge via `issue_vet_script` (`src/farmbench/tools/registry/animal-care.ts:1578`). NAV via `computeNav` (`src/farmbench/engine/scoring.ts`). |
| Exact source symbols | `HerdDiseaseState`, `HerdState`, `recordTreatment`, `recordHerdDiagnostic`, `orderStandstill`, `recordDiseaseControlZone`, `appendMaterialVectorEpisode`, `healthEpisodes`. |
| Evidence class | `source-verified` |

## State-truth assertions

- A caller cannot set a grade, health label or clear flag to bypass the gate: `IGNORED_MOVEMENT_CLEAR_FLAGS` are echoed as `ignoredArgs` and never honoured (`src/farmbench/engine/livestock-movements.ts`), `livestockSaleGate` reads `herd.clinicalSick === true` only (`isClinicallySick`, `src/farmbench/engine/livestock-health.ts:48`), and withdrawal comes only from `herd.treatments`.
- A purchased herd has no disease stamp immediately after `buy_livestock` (see Gate 01 gap); infection is stateful only once `advanceHerdDisease` or an exposure writer runs.
- The `livestock_disease` event does **not** write `HerdDiseaseState`; it only reports in `diseasePenalties`.

