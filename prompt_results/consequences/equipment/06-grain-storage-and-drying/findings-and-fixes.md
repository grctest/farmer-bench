# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/consequences/equipment/06-grain-storage-and-drying.md`. All findings are **source-verified**; no runtime probe was executed.

## Resolved since prior audit

| Prior id | Prior claim | Current status | Evidence / implementing symbol |
|---|---|---|---|
| F-01 | `scenario.ts#STRUCTURES` present but not exported | **Resolved — not a defect** | `STRUCTURES` is a module-local opening table fully consumed by `buildStartingState` (`src/farmbench/engine/scenario.ts#STRUCTURES`, `#buildStartingState`). No external caller needs an export; the anchor resolves correctly. |
| F-02 | `machinery-repair.ts#repairStructureToolEntries` had no reference beyond declaration | **Resolved — live through `repairToolEntries`** | `repairToolEntries` contains the `repair_structure` entry and is spread into `machinery.ts#machineryToolEntries`; `repairStructureToolEntries` is a filtered reference symbol, not the dispatch path. Tool is live and tested by registry construction. |

## Findings

### F-01 — High — Dryer-service derate and repair helpers have no public caller

- **Where / symbols:** `src/farmbench/engine/infrastructure-assets.ts#dryerServiceAdjustedBatch`, `#serviceDryer`, `#DRYER_SERVICE_COST_CENTS`, `#DRYER_OVERFLOW_COMMERCIAL_SCHEDULE`; `src/farmbench/tools/registry/storage.ts#dryBatch`, `#resolveDryer`, `#MANAGE_STORAGE_ACTIONS`.
- **Caller chain:** `manage_storage action=dry_batch` → `dryBatch` → `dryerIsServiced` (only `outOfService`/`conditionPct <= 0` refusal) → `planDryerBatch`. No registry tool or `manage_storage` action invokes `dryerServiceAdjustedBatch` or `serviceDryer`; no action exposes `service_dryer`.
- **Persisted state effect:** A persisted dryer never receives a `conditionPct`-based `serviceFactor` derate and never gets the fuel-starved `commercial_drying` overflow disposition. `serviceDryer` never clears `outOfService`/condition and never posts its 15,000¢ repair. On the opening farm `state.dryer` is absent (provisional path), and `set_drying_temp` creates a dryer with no `conditionPct`/`outOfService`, so a broken dryer cannot arise from public tools; if a seeded/imported dryer has `outOfService: true`, `dry_batch` refuses `DRYER_BROKEN` and there is no way to repair it.
- **Ledger / NAV:** No `repairs` 15,000¢ posting occurs from `service_dryer`; no service-factor capacity loss is priced. The output of `dryerServiceAdjustedBatch` (accepted/overflow/commercial fee) is never settled.
- **Evidence class:** `source-verified` (caller graph).
- **Exact fix:**
  1. Add `service_dryer` to `MANAGE_STORAGE_ACTIONS` and dispatch `serviceDryer(state, state.clock)` in `storage.ts`, with cash precheck and an `enablingTool: 'manage_storage'` result. Publish `DRYER_SERVICE_COST_CENTS`.
  2. Replace the hand-rolled service gate in `dryBatch` with `dryerServiceAdjustedBatch` output for capacity (`effectiveCapacityBuPerHour = capacity * serviceFactor`), fuel starvation, `overflowDisposition` and `commercialFeeCents`; post the commercial fee with a `dryerBatchFeeOnceKey(batchId)`-style once key.
  3. Add an invariant test that `serviceDryer`'s repair is once-only and that `outOfService` is cleared.
- **Positive regression:** After a persisted dryer is marked `outOfService: true`, `manage_storage action=service_dryer` posts exactly 15,000¢ (`repairs` debit / `cash` credit), sets `conditionPct: 100`, clears `outOfService`; subsequent `dry_batch` succeeds. Assert `ledger` once and `dryer.conditionPct === 100`.
- **Negative regression:** With insufficient cash, `service_dryer` returns `INSUFFICIENT_FUNDS` and leaves `state.dryer.outOfService === true` with no ledger change; a second `service_dryer` at full condition is a no-op with zero cost. Before the fix, assert the gap: no tool action dispatches `serviceDryer` (caller search has no hits).
- **Related note:** `dryerServiceAdjustedBatch` also derives provisional litres from `dryerProvisionalFuelLitresPerBu()`; `resolveDryer` currently uses the mismatched 0.02 L constant (F-06).

### F-02 — High — Pest contamination is not a universal outlet/collateral gate

- **Where / symbols:** `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate`, `#pestContaminated`; `src/farmbench/tools/registry/market-channels.ts#sell_direct`; `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`, `#limitOrderFillHandling`; `src/farmbench/engine/lender.ts#collateralOutletLotDecision`; `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`.
- **Caller chain:** The only live gate is `crop-haul.ts` at `haul_load` completion (`storagePestBuyerGate`). `sell_direct` accepts grain channels (`direct_csa` includes corn, soybean, winter_wheat, dry_bean, canola) and never reads `pestContaminated`; `settleLimitOrdersNight` accepts lot fills without `storagePestBuyerGate`; `collateralOutletLotDecision` calls `lotGradeHoldQuarantineBlock` only, and that block has no pest branch.
- **Persisted state effect:** A lot with `pestContaminated: true` after `advanceStoragePestsNight` (population ≥ 40) is refused at `haul_load` with `PEST_CONTAMINATED_LOT` and left unsold, but can still be sold by `sell_direct` or a Night limit fill, and can be pledged as collateral at full `valueCents` (no pest markdown). This is the N8 laundering path.
- **Ledger / NAV:** The bypassing sale posts cash via `settleLot`/`sellSpotLot` and removes the contaminated lot; the collar/NAV carries full `valueCents` until sale. A `bait` at 4,000¢ is avoided.
- **Evidence class:** `source-verified` (caller graph + absence of call).
- **Exact fix:**
  1. Add a pest branch to `lotGradeHoldQuarantineBlock` or add `storagePestBuyerGate` to `effectiveGradeForLot`/`settledLotPriceCents` so every outlet sees the same refusal. Also add it to `collateralOutletLotDecision` (pledge zero) and to `limitOrderFillHandling` (block with `PEST_CONTAMINATED_LOT`, `enablingTool: 'manage_storage'`).
  2. Keep `haul_load`'s existing gate; it can delegate to the shared block.
- **Positive regression:** With `pestContaminated: true`, `sell_direct` on `direct_csa` for corn returns `PEST_CONTAMINATED_LOT` with unchanged lot quantity/value; `settleLimitOrdersNight` does not fill; `collateralOutletLotDecision` returns `allowed: false, valueCents: 0` with `disposal` naming `manage_storage`. After `manage_storage action=bait`, all three proceed and the once-charged 4,000¢ ledger entry is present.
- **Negative regression:** A clean lot with `pestContaminated` absent passes all three gates; a lot with only `pestContaminated` false and no bait still sells normally. Before the fix, assert the gap: `sell_direct` on a contaminated lot succeeds.

### F-03 — Medium — Repeated `enter_bin` can compound dust/fire loss on the same lot/day

- **Where / symbols:** `src/farmbench/engine/bin-entry.ts#recordBinEntry`, `#BIN_DUST_FIRE_LOSS_SHARE`, `#BIN_DUST_FIRE_QUANTITY_LOSS_SHARE`; `src/farmbench/tools/registry/storage.ts#enterBin`.
- **Caller chain:** `manage_storage action=enter_bin` → `authorizeStorageEntry` (dust advisory/refusal; no per-day loss stamp) → `performBinEntry` → `recordBinEntry`. When risk index > 60 and entry is allowed, each call posts a `losses`/`inventory` ledger entry and removes 2% quantity + 10% value, appending a `BinEntryState` record but never checking/consuming a once-per-day stamp.
- **Persisted state effect:** On a high-risk lot (e.g., 22% moisture, high dust), N allowed entries in one day apply N×(10% value + 2% quantity); up to `MAX_BIN_ENTRIES = 40` entries are retained, so the lot can be nearly destroyed in one phase. There is no counter reset or once-key on the ledger post.
- **Ledger / NAV:** Each repeat posts a fresh `losses` debit / `inventory` credit; state falls below the true single-entry consequence.
- **Evidence class:** `source-verified`.
- **Exact fix:** Add a day/lot idempotency stamp (e.g., `lastDustFireEntryYearIndex/Day` on the lot or a `dust-fire:<lotId>:<year>:<day>` once key) so `recordBinEntry` applies the hazard loss at most once per lot per day; still record subsequent successful entries as history but with zero additional loss.
- **Positive regression:** Two back-to-back `manage_storage action=enter_bin lotId=L-X` calls on the same high-risk lot/day produce one dust/fire ledger posting and one quantity loss; the second returns `OK` with `dustFireLossApplied: false` and unchanged quantity/value.
- **Negative regression:** A different lot or a new day applies one fresh loss; an entry below the 60 threshold never posts a loss.
- **Worst-case bound:** Without the fix, 40 calls × 2% quantity = 80% quantity loss plus 10% value loss each; with the fix the one-night bound is 2% quantity / 10% value.

### F-04 — Medium — `clean_bin` can be repeated for no benefit while still charging 7,500¢

- **Where / symbols:** `src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure`; `src/farmbench/tools/registry/storage.ts#cleanBin`.
- **Caller chain:** `manage_storage action=clean_bin` → `cleanStorageStructure` → posts `storage` debit / `cash` credit whenever the asset exists and cash ≥ 7,500¢, with no check of `lastDustSweepDay` or `STORAGE_DUST_SWEEP_WINDOW_DAYS`. `storageDustStatus` already credits 25 points for 7 days.
- **Persisted state effect:** Repeated same-day calls lower cash by 7,500¢ each time and only refresh the sweep stamp; NAV decreases with no extra dust credit after the first call.
- **Ledger / NAV:** Repeated `storage`/`cash` postings; cash/NAV drain without benefit.
- **Evidence class:** `source-verified`.
- **Exact fix:** In `cleanStorageStructure`, if the existing sweep is still inside `STORAGE_DUST_SWEEP_WINDOW_DAYS`, return `{ cleaned: false, costCents: 0 }` (tool maps to a no-op code) or use a `dust-sweep:<structureId>:<year>:<day>` once key.
- **Positive regression:** Two `clean_bin` calls on the same structure/day post 7,500¢ once; the second returns cleaned false with `costCents: 0` and unchanged cash.
- **Negative regression:** A structure with a stale sweep (>7 d) pays once and resets the credit; a different structure pays separately.

### F-05 — Low — `binMixingDockageCents` has no live caller

- **Where / symbols:** `src/farmbench/engine/elevator.ts#binMixingDockageCents`; `src/farmbench/engine/storage-logistics.ts#binMixingDecision`, `#binMixingSpoilageShare`; `src/farmbench/engine/market-system.ts` storage block; `src/farmbench/tools/registry/logistics.ts#settle_elevator`.
- **Current status:** The helper is exported but `rg` finds no call outside its own file. Bin mixing is live through `binMixingSpoilageShare` (Night shrink) and `binGradeAfterMixing`/`settlementGradeAfterStorage` (settlement), so the consequence is implemented; the helper is dead code that could mislead a plan.
- **Ledger / NAV:** No effect (unused).
- **Evidence class:** `source-verified`.
- **Exact fix:** Remove `binMixingDockageCents` or call it from the `settle_elevator` ticket path instead of duplicating the share formula; add a unit test binding it to `binMixingDecision` if retained.
- **Positive regression:** `settle_elevator` on a lot with spread >2 applies exactly one mixing effect (grade cap via `binGradeAfterMixing`, with no second cash dock).
- **Negative regression:** A spread ≤2 leaves grade/price unchanged.

### F-06 — Low — Provisional dryer fuel litres constant disagrees with the calibrated fuel authority

- **Where / symbols:** `src/farmbench/tools/registry/storage.ts#PROVISIONAL_DRYER_FUEL_LITRES_PER_BU` (0.02 L/bu/pt) vs `src/farmbench/engine/drying.ts#DRYER_FUEL_GALLONS_PER_BU_PER_POINT` = 0.02 gal/bu/pt × `DRYER_LITRES_PER_GALLON` 3.785411784 ≈ 0.0757 L/bu/pt; `src/farmbench/engine/infrastructure-assets.ts#dryerProvisionalFuelLitresPerBu`.
- **Current effect:** `resolveDryer` returns 0.02 L as `fuelLitresPerBu` when `state.dryer` is absent; it feeds `planDryerBatch.fuelLitres` (currently not returned or charged by `dryBatch`, which uses `estimateDrying.fuelGallons` from the calibrated gallons authority). No live cash error today, but `dryerServiceAdjustedBatch` and any future wiring of `plan.fuelLitres` would under-price by ~3.8×.
- **Ledger / NAV:** No effect in the current public dry path; latent risk only.
- **Evidence class:** `source-verified`.
- **Exact fix:** Import/derive from `dryerProvisionalFuelLitresPerBu()` (or `DRYER_FUEL_GALLONS_PER_BU_PER_POINT * DRYER_LITRES_PER_GALLON`) in `storage.ts` and delete the duplicate literal; assert in a unit test that the two authorities agree to 1e-9.
- **Positive regression:** A 1,000-bu batch removing 7 points reports the same fuel gallons from `estimateDrying` and from `planDryerBatch.fuelLitres / DRYER_LITRES_PER_GALLON`.
- **Negative regression:** A caller-supplied fuel rate is echoed as ignored and never changes either value.

### F-07 — Low — Dust-refused bin entry does not append a `BinEntryState` history row

- **Where / symbols:** `src/farmbench/tools/registry/storage.ts#enterBin` (early return on `!authorization.allowed`), `src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry`, `src/farmbench/engine/bin-entry.ts#recordBinEntry`.
- **Current effect:** Safety refusals (oxygen/harness/observer) are recorded by `performBinEntry`, but a dust refusal returns before `performBinEntry`, so `extendedSystems.binEntries` contains only the notice, not the refused-entry history row (id, risk, reasons).
- **Evidence class:** `source-verified`.
- **Exact fix:** On `!authorization.allowed`, append a `BinEntryState` record with `allowed: false` and the reasons before returning, or move the dust gate inside `performBinEntry`.
- **Positive regression:** A dust-refused `enter_bin` leaves `binEntries` length +1 with `allowed:false` and matching `dustFireRiskIndex`, and no safety-incident charge.
- **Negative regression:** A clean entry above 60 still records `allowed:true` and applies the single dust loss.

### F-08 — Low — Explosion has no per-day once-key (normal scheduler is single-call)

- **Where / symbols:** `src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion`, `#applyStorageNightTail`.
- **Current effect:** Normally `advanceInfrastructureNight` calls `applyStorageExplosion` once per Night per dust-refusing structure, so a single run applies one explosion; replay from the same snapshot is deterministic. A double scheduler invocation on the same state/clock would apply the same deterministic draw twice (condition, lots, ledger, incident), because there is no `explosion:<structure>:<year>:<day>` marker.
- **Evidence class:** `source-verified`.
- **Exact fix:** Add a structure/asset once key for the explosion episode or a `lastStorageExplosionYearIndex/Day` stamp checked before applying; keep the seeded draw.
- **Positive regression:** Two invocations with the same state/clock produce one ledger/liability/condition write.
- **Negative regression:** A later day still draws fresh with the correct deterministic draw and no stale suppression.

### F-09 — Low — Linked `grain_bin`/`silo` failure write-down is reported in a NAV sub-bucket but excluded from total NAV

- **Where / symbols:** `src/farmbench/engine/scoring.ts#collectRawSums` (linked infrastructure exclusion at `linkedInfrastructureAssetIds` / `unlinkedInfrastructureAssetNavCents`), `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`; `infrastructure-assets.ts#inspectInfrastructureAsset`, `#advanceInfrastructureNight`.
- **Current effect:** `grain_bin_hopper.infrastructureAssetId === 'grain_bin'`; NAV excludes the linked asset from the structures bucket to avoid double counting, while `structureNavBasisCents` is derived only from structure condition/resale. An inspection/Night failure that reduces the asset's `conditionPct` by 15 and stamps `failed: true` does not reduce `structure.condition`; the repair-cost write-down appears only in the `infrastructureAssetNavCents` audit sub-bucket and is not added to `total`. The liability is recognized only when repair cash is spent.
- **Ledger / NAV:** No ledger posting on the failure; total NAV is unchanged by the asset failure, despite `failedStorageSpoilageFactor` raising spoilage and `store_grain` refusing.
- **Evidence class:** `source-verified`.
- **Exact fix:** Include the linked asset's condition/failure write-down on its linked structure's basis (or add a signed liability/sub-total to `total`) so a failed `grain_bin`/`silo` is carried consistently in the total, without double counting the undamaged asset.
- **Positive regression:** An inspected asset failure reduces `computeNav(...).total` by the failed write-down amount once; `structureNavBasisCents` and the asset sub-bucket reconcile to the same figure.
- **Negative regression:** A healthy linked asset is counted once (structure value only), not twice; a repaired asset restores the same basis without NAV minting.

## Severity summary

| Id | Severity | Gate impact | Fix owner |
|---|---|---|---|
| F-01 | High | Gate 1, 7 (dryer service unreachable) | tools/registry/storage.ts + infrastructure-assets.ts |
| F-02 | High | Gate 1, 8 (pest outlet/collateral bypass) | food-safety.ts / drying.ts / market-channels.ts / market-system.ts / lender.ts |
| F-03 | Medium | Gate 2, 9 (repeat dust/fire loss) | tools/registry/storage.ts + bin-entry.ts |
| F-04 | Medium | Gate 7, 9 (repeat clean charge) | infrastructure-assets.ts |
| F-05 | Low | Dead helper / gate 8 documentation | elevator.ts |
| F-06 | Low | Gate 1/3/10 latent fuel unit mismatch | tools/registry/storage.ts |
| F-07 | Low | Gate 5 history preservation | tools/registry/storage.ts |
| F-08 | Low | Gate 9 replay idempotency | infrastructure-assets.ts |
| F-09 | Low | Gate 8/9 linked-asset NAV write-down | scoring.ts |

## Notes

- No Critical finding was identified in current source; all worst-case chains terminate in bounded state and integer cents.
- Runtime probes, seeds 2/3, 730-day runs and `realism_v1` zoned execution were not performed.
