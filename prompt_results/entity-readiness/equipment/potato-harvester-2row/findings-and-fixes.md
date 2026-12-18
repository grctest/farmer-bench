# Findings and fixes — `potato_harvester_2row`

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change, the evidence class, and a paired positive/negative regression scenario. Findings in this pack were re-derived from current source; the prior report was treated as a historical lead only.

| ID | Severity | Status | Title |
|---|---|---|---|
| PH-USED-NAV | Medium | Open (re-derived current) | Used purchase mints NAV ≈59% below its price |
| PH-STORE-PREFLIGHT | Medium | Open (re-derived current) | Full-store preflight is bushel-only; a full cwt root cellar does not block a lift |
| PH-LIFT-WINDOW-GUARD | Medium | Open (new) | The 35-day harvester's lead guard uses the *planting* window, not the lifting window (only the beet lifter is mapped to the lifting rule) |
| PH-CUSTOM-HIRE | Medium | Open (re-derived current, partially mitigated) | No dedicated potato-lift contractor service |
| PH-COMBINE-CALIB-STAMP | Low | Open (new) | Every `harvest` machine, including the trailed lifter, is stamped with a `combine` calibration clock |

**Critical 0 · High 0 · Medium 4 · Low 1.**

---

## PH-USED-NAV — Used purchase mints NAV far below its price

**Severity:** Medium · **Evidence:** source-verified arithmetic + committed-artifact catalog row.

**Claim.** A used unit costs `3,570,000c` but is minted with `condition: 58`, `engineHours: 2000` and `fullConditionValueCents = purchase_price_cents (6,800,000)`; its minted `resaleValueCents` is the *engine sale quote* (`realisticResaleValueCents` → `appraisalResaleCents`), not a condition-only multiple. Current arithmetic: `6,800,000 × 0.58 = 3,944,000`; wear `2000/5000 = 0.40`; age `floor(2000/1000)=2` → `2×0.05 = 0.10`; after wear/age `3,944,000 × 0.50 = 1,972,000`; 25% haircut → `1,479,000c`. `scoreFarmRun` adds `machine.resaleValueCents`, so buying used instantly lowers NAV by `3,570,000 − 1,479,000 = 2,091,000c` (~59% of price). The published `used_price_cents` therefore does not correspond to the asset value the benchmark credits.

**Authority:** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (buy_machine used-mint block: `fullConditionBasisCents`, `resaleValueCents`); `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts`), `#USED_MACHINE_SALE_HAIRCUT_PCT`; `src/farmbench/engine/scoring.ts` machinery NAV fold.

**Fix.** In `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (used-mint), stamp `fullConditionValueCents` from the *used price paid* (`costCents`) rather than new `purchase_price_cents`, or explicitly document and disclose `mintedNavCents` in the buy result so the agent sees the ~59% gap at acquisition. Keep `realisticResaleValueCents` as the single resale authority — do not introduce a handler-local price.

**Regression scenarios.**
- Positive: buying a used unit at `3,570,000c` and immediately settling `sell_machine` reconciles to one published condition/hours basis with no *second* haircut; new-vs-used NAV comparison shows only the published discount.
- Negative: an immediate used buy→sell must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote − price paid) exactly once (no hidden ~2.09M c write-down).

---

## PH-STORE-PREFLIGHT — Full-store preflight is bushel-only

**Severity:** Medium · **Evidence:** source-verified.

**Claim.** The harvest-completion BIN_FULL preflight filters `structure.capacityUnit === 'bu'` and computes `expectedLotBushels`; a potato stand's `yieldUnit` is `cwt/ac` and `oilseedBushelWeight('potato')` is undefined, so `expectedLotBushels = null` and the guard is skipped entirely. A full root cellar (cwt) therefore does not block the lift and the lot is booked into no storage. `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt` is an exported cwt occupancy authority, but this preflight has no caller of it. This is the prompt's HARV-02.

**Authority:** `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (BIN_FULL block, `bushelStructures` / `expectedLotBushels`); `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt`, `#rootQuantityCwt`, `#storageCapacityAvailable`; `src/farmbench/catalog/data/crops/potato.json` (`yield_unit: cwt/ac`, `base_price.unit: cwt`).

**Fix.** Extend the BIN_FULL preflight in `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` with a root-weight branch: when `crop.base_price.unit` is `cwt` (or any root weight unit), total `rootOccupancyCwt(state.inventory, structure.id, '')` against the structure's cwt capacity using `rootQuantityCwt`/`storageCapacityAvailable`, and emit a `STORAGE_FULL`/`BIN_FULL`-style code with an enabling tool (`sell_product` / `manage_storage`) and requeue the order with the stand intact.

**Regression scenarios.**
- Positive: a full root cellar blocks the lift with the storage-enabling tool, whatever the lot unit; the stand, ledger and inventory are untouched and the order requeues.
- Negative: a cellar with room accepts the lift and the cwt reconciles to available capacity exactly.

---

## PH-LIFT-WINDOW-GUARD — Lead guard uses the planting window, not the lifting window

**Severity:** Medium · **Evidence:** source-verified.

**Claim.** `EQUIPMENT_LIFTING_CROP` maps only `beet_defoliator_lifter → sugar_beet`, so `liftingWindowRefusal` (which compares arrival against the crop's **`date_range` harvest window**) is neutral for `potato_harvester_2row`. Instead, `buy_machine`/`lease_machine` apply `latePlantingWindowVerdict`: because the harvester's `crop_scope` is the single crop `potato`, it resolves `finalPlantingDayForCrop('potato') = 140` (Jan-based ~May 20) and refuses any new order whose `day + 35 > 140`. Consequences: (a) a perfectly reasonable early/mid-season harvester purchase (e.g., run day 130 → arrival 165, still months before the Aug 15–Oct 15 lift) is refused with the semantically wrong `LEAD_TIME_AFTER_PLANTING_WINDOW` code whose `alternative` is `buy_machine {used:true}`; (b) the guard that *is* right for a harvester — `OUTSIDE_LIFTING_WINDOW`, comparing arrival to the potato harvest window — is never applied. The agent is misled about why an order is refused and cannot see a lifting-window-specific deadline. The beet lifter is correctly mapped; the potato lifter is not.

**Authority:** `src/farmbench/tools/registry/machinery.ts#EQUIPMENT_LIFTING_CROP`, `#liftingWindowRefusal`, `#latePlantingWindowVerdict` (both called by `buy_machine` and `lease_machine`); `src/farmbench/engine/timing-curves.ts#finalPlantingDayForCrop`, `#NON_RMA_FINAL_PLANTING_DAYS (potato: 140)`; `src/farmbench/catalog/data/equipment.json#potato_harvester_2row.lead_time_days (35)`; `src/farmbench/catalog/data/crops/potato.json#harvest.window (Aug 15–Oct 15)`.

**Fix.** Add `potato_harvester_2row: 'potato'` to `src/farmbench/tools/registry/machinery.ts#EQUIPMENT_LIFTING_CROP` so `liftingWindowRefusal` publishes `OUTSIDE_LIFTING_WINDOW` against the harvest window. Separately, make `latePlantingWindowVerdict` skip planting-only crops when the machine's sole capability is `harvest` (pass catalog capabilities into it), so a harvester is never refused for missing a planting deadline.

**Regression scenarios.**
- Positive: buying a new potato harvester whose +35-day arrival exceeds Oct 15 is refused with `OUTSIDE_LIFTING_WINDOW` against the harvest window; buying in time succeeds; a mid-season harvester purchase whose arrival precedes the lift is accepted rather than refused for a planting deadline.
- Negative: a refused order leaves cash, machine inventory, order markers and loan sequence unchanged; used (0-day) orders are never refused by either lead guard.

---

## PH-CUSTOM-HIRE — No dedicated potato-lift contractor service

**Severity:** Medium · **Evidence:** source-verified (partially mitigated in current source).

**Claim.** `CONTRACTOR_SERVICE_IDS`/`ContractorService` contain `combine_harvest` but no `potato_harvest`/`potato_lift`, and `hire_contractor`'s `validServices` list has no potato service; discovery (`get_contractor_market`, `get_machinery_status`) advertises no lifting option. The buy-vs-custom-hire comparison is therefore one-sided *in discovery and rate basis*. Mitigation found in current source: `hire_contractor` with `service: 'combine_harvest'` maps to `operation: 'harvest'` and falls back to a scoped `specialist`/`header`/`mower` whose `crop_scope` covers the standing crop — which resolves `potato_harvester_2row` — then calls `applyCropWorkOrderCompletion`, so a real cwt potato lot can be booked. The path exists but is labelled/priced as generic combining.

**Authority:** `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS`, `#BASE_RATE_CENTS`, `#BASE_POOL_CREW_DAYS`; `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`validServices`, `opMap`, scoped-header fallback, synthetic `applyCropWorkOrderCompletion` call).

**Fix.** Add a `potato_harvest` service to `src/farmbench/engine/contractor-capacity.ts#ContractorService`, `#CONTRACTOR_SERVICE_IDS`, `#BASE_RATE_CENTS`, `#BASE_POOL_CREW_DAYS`, `#PEAK_WEEK`, `#CONTRACTOR_SERVICE_LABELS` and the `validServices`/`opMap` lists in `src/farmbench/tools/registry/machinery/hire-contractor.ts`, so the quote and crew pool reflect lifting rather than combining.

**Regression scenarios.**
- Positive: an agent without the harvester hires a quoted potato-lift crew and the lift books a cwt lot whose quality follows persisted stone/blight state.
- Negative: booking a lift must not move tubers without the crew-days actually reserved, and a caller rate cannot create crews.

---

## PH-COMBINE-CALIB-STAMP — `combine` calibration stamp on a trailed lifter

**Severity:** Low · **Evidence:** source-verified.

**Claim.** `deliveredCalibrationDays` maps every `harvest` capability to the `combine` calibration kind, and `buy_machine` stamps `calibrationDays: { combine: ordinal }` unconditionally on harvest-capable purchases — including `potato_harvester_2row`. Today this is harmless because `applyCombineLoss` and `isCatalogCombine` gate rotor/dockage loss on catalog `kind === 'combine'`, which the specialist lifter is not. But the persisted seam advertises a routine the trailed lifter does not have; a future caller keyed only on the stamp would charge combine loss to a potato lift. No digger-depth/web-speed/stone-separator calibration is exposed, which is appropriate for this lifter.

**Authority:** `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays`, `#kitCalibrationDays`; `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`; `src/farmbench/engine/machinery-system.ts#applyCombineLoss`, `#isCatalogCombine`.

**Fix.** In `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays`, derive the kind from the catalog row's `kind` (only `kind === 'combine'` stamps `combine`), or add a `potato_harvester` calibration kind if a real routine is intended; leave `tyres` stamping governed by an explicit attachment rather than the harvest capability.

**Regression scenarios.**
- Positive: buying a trailed lifter stamps no `combine` calibration clock, and an overdue combine interval cannot change a potato lot.
- Negative: buying a genuine combine still stamps the 365-day combine interval and an overdue combine takes rotor loss.

---

## Resolved since prior audit (do not re-report as open)

Re-derived from current source; the earlier report is a historical lead only.

- **PH-COLD-CAP (prior Medium) — RESOLVED in current source.** `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is now enforced in `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`if (exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP) return machine;`). `machineColdExposureLossPct` still caps a single night at 8% and decays by `1/(1+0.25n)`, but the annual night cap closes the unbounded-loss path.
- **COMMON-06 — RESOLVED** (`input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` admits `recommendationId`; `registry-types.ts#TOOL_ARG_ALIASES` mirrors `recommendation_id` → `recommendationId` at invoke).
- **COMMON-08 — RESOLVED** (`machinery-logistics.ts#lay_up_machine` is provider-visible and returns `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`INSUFFICIENT_FUNDS`/`MACHINE_BUSY`; posts one 8,500c ledger line).
- **Post-call invariants — RESOLVED** (`runner/dispatcher.ts` calls `assertStateInvariants(nextState)` on post-invoke state).
- **F-EQ-02 — RESOLVED** (`machinery-system.ts#createMachinerySystem` calls `applyMachineOdometer` unconditionally on every night tick in every ruleset).
- **Lead-window refusal and crop-scope gate — RESOLVED for the beet lifter and at activation** (`machinery.ts#liftingWindowRefusal`, `scheduler/machine-capability.ts#machineCapabilityVerdict` root-crop branch). *Caveat:* the potato harvester is not mapped to the lifting-window rule and instead falls under the planting-window guard — see PH-LIFT-WINDOW-GUARD, a distinct open finding.

Back to the [index](README.md).
