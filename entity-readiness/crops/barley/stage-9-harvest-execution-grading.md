# Stage 9 — Harvest execution and quality grading

**Verdict: Partially functional.** Combine/header checks, rotor/cracked-grain loss, integer bushel lots at 48 lb/bu and the `malting`/`feed` grade are wired into harvest settlement. There is no DON/mycotoxin status persisted on the lot and no DON rejection gate (B-02); a plan/source protein-spec discrepancy remains unreconciled (B-08). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| `checkMachineConfigure`, `headerCoversCrop` | `machinery.ts:463,527`; activation `registry-work-order-activation.ts:837,852`; tool `machinery-configure.ts:125,143` | source-verified | Executed |
| `COMBINE_SETTING_WINDOWS`, `combineRotorLossPct`, `crackedGrainDockPct`, `applyCombineLoss` | `machinery.ts:1033,1054,1083`; `machinery-system.ts:298,736-789` | source-verified | Executed |
| `applyCombineLoss`/`headerMismatchOutcome`/`rockIngestionOutcome` in harvest | `crop-completion.ts:995-1019,1161-1196`; `harvest.ts:280-356` | source-verified | Executed |
| Integer bushels at 48 lb/bu | `harvestToInventory` `harvest.ts:434-459`; bushel weights `core/units.ts#BUSHEL_WEIGHT_POUNDS`; 48 from grain profile | source-verified | Effective |
| 15% severe-moisture gate | `markets-tool-sell-spot.ts:297-327` | source-verified | Effective |
| Grade/protein/germination persisted | lot `grade`, `moisturePct`, `testWeight`, `harvestReport.proteinPct/germinationPct/phiViolated` `storage-state.ts:40-47`, `crop-completion.ts:1198-1199` | source-verified | Effective (DON absent B-02) |
| `maltingBarleyQuality` 9–12.5%, ≤13.5%, ≥95%, ≥0.75 | `crop-quality.ts:720-758`; live `crop-completion.ts:981` | source-verified | Effective |
| DON rejection of malting | no lot DON field; trap prose only `specialty-contracts.ts:653-656`; `diseaseGrade` shadowed `crop-completion.ts:1168-1181` | source-verified | Gap (B-02) |
| Plan 11.5–13.5% discrepancy | `plans/13-content-catalogs.md:74`, `plans/04-agronomy.md:463` vs source band | historical + source-verified | Gap (B-08) |
| Rejected work rolls back rather than minting lot | header mismatch refused at order creation (`registry-work-order-harvest.ts:144`); `harvestToInventory` throws on invalid quantity/value; `invokeBatch` transactional rollback (`dispatcher.ts:1557+`) | source-verified | Executed |

## Full trace

- **Public tool/action + exact schema.** `harvest_field`/`schedule_harvest` (`field_work`) accept `fieldId`, `machineId`, `operatorId`, header choice, concave/fan/ground-speed settings, `rockTrapEngaged`; `check_machine_configure` validates factory options/header coverage (`machinery-configure.ts`); `manage_harvest` records cart/crew/straw fate. Rejection codes are typed (`tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`), not harness faults.
- **Registration/availability predicate.** Harvest work orders are `field_work`, capacity-bound; header mismatch is rejected at order creation (`registry-work-order-harvest.ts:144`), not paid and forgotten; `activate_work_order` reports machine/operator and enabling tool.
- **Handler.** `applyCropWorkOrderCompletion` (`crop-completion.ts:640-1300`) computes `harvestMoisturePct`, loss factors, `settledValueFactor` (`:1138-1147`), `testWeightBand`, lot `grade` (`:1168-1181`), `harvestReport` (`:1185-1199`), residue (`:1249-1267`), and calls `harvestToInventory` (`:1152`).
- **Engine mutation.** New `InventoryLotState` lot with `L-${order.id}`; soil nutrient export via `settleCropNutrientsAtHarvest` (`:873`); machinery downtime from rock ingestion (`:1011-1019`); field history appended after sale/settlement.
- **Scheduler/Night caller.** `createSchedulerSystem` gates completion; `applyCombineLoss` machinery night pass (`machinery-system.ts:298`); `runTick` checks invariants (`tick.ts:103`).
- **Persisted state + invariants.** Lot quantity/value are safe integers (`harvest.ts:438-459`), lot IDs unique, `harvestReport.proteinPct` validated by `invariants-foundation.ts:116`; `assertStateInvariants` checks inventory bounds; `phiViolated` recorded.
- **Observation/alert.** `readGrainLotQuality` (`harvest.ts:493-519`) exposes protein/test weight to observation and sale tools; `get_field_status` shows predicted harvest moisture; `get_inventory` shows grade/moisture/report; no DON readout (B-02).
- **Ledger/NAV settlement.** Lot `valueCentsPerUnit = crop.base_price.amount_cents × settledValueFactor` (`crop-completion.ts:1182-1184`); no cash until sale; inventory enters NAV (`scoring.ts:452-509`).
- **Exact source symbols.** `crop-completion.ts#applyCropWorkOrderCompletion`, `#maltingBarleyQuality` call `:981`; `crop-quality.ts#maltingBarleyQuality:720`, `#grainTestWeightBand:864`; `harvest.ts#harvestToInventory:418`, `#readGrainLotQuality:493`; `machinery.ts#checkMachineConfigure:463`, `#headerCoversCrop:527`, `#COMBINE_SETTING_WINDOWS:1033`; `registry-work-order-harvest.ts:144`.
- **Evidence class.** `source-verified`, except plan text which is `historical`. `runtime-probed`: none.

## Gaps carried forward

B-02 (DON/Fusarium rejection), B-08 (protein spec discrepancy). Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md).
