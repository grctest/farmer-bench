# Gate 7 — Recoverable at real cost

**Required proof:** treatment, cleanup, repair, drying or disposal is reachable, priced once and bounded; history is retained.

**Verdict: Partially functional** (source-verified). Most recovery paths are priced once with retained history; the material-vector episode has no clearance writer and the honey residue clearance is not bound to the affected colony (F-01-02, F-01-05).

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action:treat` · `manage_storage action:dry_batch` · `dispose_refused_lot` / `dispose_contaminated_eggs` · `clear_honey_residue` (`src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue`) · care chores |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` · `#availableToolsForState` |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` · `src/farmbench/tools/registry/storage.ts` `manage_storage` entry (inline `invoke`, line 2354) · `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` |
| Engine mutation | `src/farmbench/engine/livestock-health.ts#recordTreatment` (withdrawal only, no heal) · `src/farmbench/engine/drying.ts#dryGrainLot` (moisture removed, heat-damage stamp retained) · `src/farmbench/engine/food-safety.ts#disposeRefusedLot`, `#disposeContaminatedEggs` (once-keyed ledger + lot removal) · `#clearApiaryResidueViolation` |
| Scheduler/Night caller | treatment precision and withdrawal advance on the Night livestock tick; drying batches progress in the Night dryer pass (`src/farmbench/engine/drying.ts#progressDryingBatch`, `#finishDryingBatch`) |
| Persisted state | `HerdState.treatments` / `treatmentPrecision` · `InventoryLotState.heatDamageApplied`, `dryingFeePaidCents` · ledger once keys `refused-lot-disposal:<lot>`, `contaminated-egg-disposal:<lot>` · `ApiaryColony.chemicalResidueViolation` |
| Observation/alert | withdrawal countdown in `#herdDecisionProjection`; `#lotConsumptionBlock` enabling tools; residue-lab responses |
| Recovery action | `recordTreatment`, `dryGrainLot`, `disposeRefusedLot`, `disposeContaminatedEggs`, `clear_honey_residue`, care chores |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (withdrawal is not healed by treatment), `#lotGradeHoldQuarantineBlock` |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry` → `#postLedgerEntry` (single posting per once key); disposal posts `losses`/`cash`; drying posts its fee |
| Exact source symbol | `src/farmbench/engine/livestock-health.ts#recordTreatment`; `src/farmbench/engine/drying.ts#dryGrainLot`; `src/farmbench/engine/food-safety.ts#disposeRefusedLot`, `#clearApiaryResidueViolation` |
| Evidence class | source-verified |

## Verified recovery properties

- Treatment does not erase the withdrawal: `checkLivestockSaleAllowed` blocks until `startedTick + withdrawalTicks <= currentTick` (`src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `#isWithdrawalComplete`, `#checkLivestockSaleAllowed`).
- Refused-lot and contaminated-egg disposal are once-keyed and remove the lot only after the ledger posting resolves (`src/farmbench/engine/food-safety.ts` lines 739-800, 813-873); a retry is a no-op through `#postOnceKeyedLedgerEntry`.
- Drying is priced and stamped: `heatDamageApplied` keeps the residual heat dock; a safe re-dry keeps the stamp (`#dryingHeatDamageApplies`).
- Care gain is capped at one day per task per day: `#careTaskClaimedThisTick` / `#careTaskClaimedThisDay` (`src/farmbench/engine/care.ts` lines 478-509, 532-537), so repeated chores cannot stack recovery.

## Defects

- **F-01-02 (High):** no recovery action ends a material-vector episode. `HealthEpisodeState.endedYearIndex`/`endedDay` exist in the type and are read by `#activeMaterialVectorEpisode`, but no tool or Night system writes them. The only exit is the 64-row roll-off. The gate's named recovery (`manage_livestock action:standstill_status`) is a read.
- **F-01-05 (Medium):** `clearApiaryResidueViolation` clears a colony flag when *any* `honey_extracted` lot in inventory has a passing `residueTestResult` (lines 1064-1070) or when a colony chain-audit row has `stage:'residue_test' && status:'pass'` (lines 1061-1063) — but the only apiary chain-audit writer records `stage:'extraction'` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts` lines 343-355). The clearance is neither colony-bound nor newer-than-the-violation, and the advertised `verified` argument is ignored (`_verified`, line 1051) without being echoed as ignored.
