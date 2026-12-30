# Findings and fixes — flower cooler

Re-derived 2026-12-29 from current source only. All findings are `source-verified`; none is `runtime-probed`. Prior IDs (`F-C1`…`F-C6`, `FC-L1`, `FC-L2`) are cross-checked against today's tree and closed items are not restated.

| ID | Severity | Status | Summary |
|---|---|---|---|
| FC-H1 | High | open | A whole-field bunch lot exceeds cooler capacity; `hold_flowers` refuses the lot and there is no split |
| FC-H2 | High | open | Unheld bunches decay on the chilled setpoint stamped at harvest |
| FC-M1 | Medium | open | Holding setpoints are engine-fixed; no action can inspect/correct a warm hold |
| FC-M2 | Medium | open | `COOLER_FULL` names `sell_product` as the enabling tool; that is not the florist outlet |
| FC-M3 | Medium | open | Fixed cooler id blocks a second cooler; gate always resolves `coolers[0]` |
| FC-L1 | Low | open | Daily operating cost posts for an empty or failed cooler |
| FC-L2 | Low | open | Observation `failed`/`enablingTool` disagree with the cooling gate on asset-failed coolers |
| FC-L3 | Low | open | Observation lacks nights-held and per-lot spoilage; `get_storage_status` omits cooler id |

Closed since the earlier audit: F-C1/F-C2 (build reaches `buildFlowerCoolerStructure`; capacity gate live in `holdFlowers`), F-C3/F-C4 (`flowerLotCoolingGate` on every outlet; `postFlowerCoolerOperatingCost`), F-C5 (nightly `advanceStoredCropQuality` from live setpoints + `failedStorageSpoilageFactor`), F-C6 (economics remain unevidenced, tracked in 13).

---

## FC-H1 — Whole-harvest bunch lot exceeds cooler capacity; no partial accept or split (High)

**Where.** `src/farmbench/tools/registry/storage.ts#holdFlowers` calls `flowerCoolerCapacityGate(state, lot.quantity, cooling.structureId)` with the **whole lot**; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` rejects any request above `remainingBunches` with `COOLER_FULL` and returns no accepted slice. There is no lot-split action for bunch lots (`manage_storage` has no quantity on `hold_flowers`, `sell_direct` requires the lot to be held first via `flowerLotCoolingGate`).

**Why it matters.** `cut_flowers` yield potential is `12_000 bunch/ac ÷ 4 cuts = 3_000 bunch/ac` (`src/farmbench/engine/crop-completion.ts` `yieldPotentialPerAcre = annualYieldPotentialPerAcre / expectedCutsPerYear`, catalog `yield_ceiling.quantity: 12000`), and opening fields are 40 ac (`src/farmbench/engine/scenario.ts`). A single cut therefore mints a lot an order of magnitude larger than `FLOWER_COOLER_BUILD_SPEC.capacityBunches = 2_400`. In normal play the bunch lot can never enter the cooler, no florist outlet will accept it (all outlets demand a held lot), and the only remaining exit is value-added processing or disposal — the cooler loop is dead for any field-sized cut.

**Fix (exact).**
1. In `src/farmbench/tools/registry/storage.ts#holdFlowers`, read an optional `quantity`/`bunches` argument (default `lot.quantity`), clamp it to `remainingBunches`, move that slice into a new lot id `${lot.id}-COOL` (carrying `storageStructureId` and the cooler setpoints), and leave the remainder in the source lot with a `remainingBunches` readout.
2. In `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`, return the accepted slice on a partial request instead of refusing, and keep `COOLER_FULL` only when `remainingBunches === 0`.

**Regression scenarios.**
- Positive: a 3,000-bunch `florist_a` lot into an empty 2,400-bunch cooler yields a 2,400-bunch held lot plus a 600-bunch unheld sibling; selling 1,200 held bunches frees capacity and the sibling can then be held.
- Negative: a full cooler (`heldBunches === capacityBunches`) refuses a new lot with `COOLER_FULL`, leaves `state.inventory` byte-identical, and names the sell outlet (see FC-M2).

---

## FC-H2 — Unheld bunches decay on the cooler setpoint stamped at harvest (High)

**Where.** `src/farmbench/engine/crop-completion.ts` stamps `holdingTempC: cooling.holdingTempC`, `holdingRhPct: cooling.holdingRhPct` on every harvested flower lot. `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` resolves `holdingMode` only when a linked cooler exists, then for an unheld lot spreads `quality.holdingTempC` / `quality.holdingRhPct` back into `advanceFlowerQuality`. `src/farmbench/engine/flower-quality.ts#flowerDecayParameters` treats any numeric `holdingTemperatureC` as `mode: 'cooler'`. Result: a lot that was **never** passed through `hold_flowers` (no `storageStructureId`) decays at 3.5 °C / 92.5 % (≈1.0 day of vase life per night) instead of the `NO_COOLER_TEMPERATURE_C = 24` / `NO_COOLER_RH_PCT = 55` curve (≈4.75 days per night).

**Why it matters.** The written intent is that a warm/uncooled hold slides to b/c/cull within a night or two. Because the harvest gate already demands a serviceable cooler, the stamped setpoint leaks onto unheld lots and the enabling tool becomes cosmetic between harvest and hold. The sale gate still catches unstored lots, so this is hidden state, not a cash leak.

**Fix (exact).** In `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, set `holdingMode: 'no_cooler'` and omit `holdingTemperatureC`/`holdingRhPct` whenever `lot.storageStructureId === undefined`; do not read the stamped values for unheld lots. (Keep the existing warmer-than-setpoint path for a linked but failed cooler.)

**Regression scenarios.**
- Positive: an unheld `florist_a` lot with a stamped 3.5 °C record and no `storageStructureId` drops to `florist_c`/`cull` after one night at the 24 °C curve; the same lot held in a healthy cooler keeps its vase life.
- Negative: a lot held in a cooler whose linked asset is `failed: true` still uses the cooler structure's setpoints with the 1.25 spoilage factor (existing FC3-FAILED-COOLER-NO-DECAY test must remain green).

---

## FC-M1 — No action can change or correct holding setpoints (Medium)

**Where.** `FLOWER_COOLER_BUILD_SPEC` (`src/farmbench/engine/infrastructure-assets.ts:399`) fixes `holdingTempC: 3.5`, `holdingRhPct: 92.5`. The only writer is `flowerCoolerStructureTemplate`; `holdFlowers` (`src/farmbench/tools/registry/storage.ts`) echoes caller `holdingTempC`/`holdingRhPct` in `ignoredArgs`, and `configure_root_store` gates on `isRootWeightUnit(lot.unit)`. No tool writes `StructureState.holdingTempC`.

**Why it matters.** The prompt requires the agent to "set and verify holding temperature and relative humidity" and to "correct a warmer-than-target hold". With engine-fixed setpoints a warm hold can never occur through the API, so the temperature/humidity curve and the "warm hold" gate cannot be exercised or distinguished from a healthy hold.

**Fix (exact).** Add a `set_cooler_setpoint` action on `manage_storage` (`src/farmbench/tools/registry/storage.ts#storageToolEntries`) that writes `StructureState.holdingTempC`/`holdingRhPct` within the published ornamental band (e.g. 1–8 °C, 85–98 % RH), rejects out-of-band values non-destructively, and reuses `flowerCoolerOperatingCostCents` for the priced load.

**Regression scenarios.**
- Positive: setting 12 °C raises `flowerCoolerOperatingCostCents`' energy leg and makes the next Night pass lose vase life at the warm rate; setting back to 3.5 °C restores preservation.
- Negative: a setpoint outside the published band is refused with a `VALIDATION_ERROR` and leaves the structure unchanged.

---

## FC-M2 — `COOLER_FULL` names `sell_product` as the enabling tool (Medium)

**Where.** `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` returns `enablingTool: 'sell_product'` on the over-capacity branch, and the full-cooler alert in `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` (line 3038) tells the agent to "sell with sell_product before cutting more". On a flower-only farm `sell_product` is a `LIVESTOCK_ONLY_TOOLS` member (`src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS` / `availableToolsForState`) and is **not** admitted; the reachable flower outlets are `settle_florist_demand` and `sell_direct` (`florist_direct` / `flower_cull`). `noticeEnablingTool` only validates registry presence, so the phantom id passes through to a text-only agent.

**Fix (exact).** Return `'settle_florist_demand'` (or an `enablingTools: ['settle_florist_demand', 'sell_direct']` array) from the `COOLER_FULL` payload in `#flowerCoolerCapacityGate`, and change the `flowerCoolerAlerts` full-cooler message to name the same outlet.

**Regression scenarios.**
- Positive: on the standard opening state after building the cooler and filling a lot, the `COOLER_FULL` response's tool name is present in `availableToolsForState(state, 'morning')`.
- Negative: the same payload must not name a tool hidden by the livestock gate on a flower-only farm.

---

## FC-M3 — One hard-coded cooler id; gate always picks `coolers[0]` (Medium)

**Where.** `src/farmbench/tools/registry/structures.ts#structuresToolEntries` (`build_structure`) sets `structureId = FLOWER_COOLER_BUILD_SPEC.id` unconditionally; a second call returns `DUPLICATE_STRUCTURE`. `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate(state, structureId?)` picks `coolers[0]` when no id is passed, and `holdFlowers` calls it with no id. A merged save with two coolers would always use the first.

**Why it matters.** Combined with FC-H1, a farmer has no way to expand cold capacity (cannot build a second cooler, cannot split a lot), so the capacity mismatch is unfixable in-game.

**Fix (exact).** Accept an optional `structureId` on `build_structure` for `flower_cooler` (allocate a free `${FLOWER_COOLER_BUILD_SPEC.id}-${n}` id) and have `flowerCoolingGate` choose the cooler with the most `remainingBunches` when `structureId` is omitted.

**Regression scenarios.**
- Positive: two coolers build, the second call is `OK`, and `hold_flowers` fills the cooler with the most headroom.
- Negative: an explicit `structureId` naming a non-existent cooler still returns `COOLING_REQUIRED` with `build_structure`.

---

## FC-L1 — Operating cost posts for an empty or failed cooler (Low)

**Where.** `src/farmbench/engine/infrastructure-assets.ts#postFlowerCoolerOperatingCost` (called nightly from `src/farmbench/engine/market-system.ts:572`) iterates every `flowerCoolerStructures` with no load or serviceability guard. An empty cooler or one whose linked asset is `failed` still debits `utilities` + `storage` against `cash`.

**Fix (exact).** Skip (or scale by `structureProvidesService(structure.condition)` and `flowerCoolerLoadBunches(state, structure.id) > 0`) inside `#postFlowerCoolerOperatingCost`; keep the once-key semantics.

**Regression scenarios.**
- Positive: a newly built, empty cooler posts zero energy/handling for the night; holding 10 bunches posts the setpoint-derived cost once.
- Negative: a second call on the same day must be a no-op (existing once-key test must remain green).

---

## FC-L2 — Observation `failed`/`enablingTool` disagree with the gate on asset-failed coolers (Low)

**Where.** `src/farmbench/engine/observe.ts` (`flowerCooler` view) computes `failed = structure.condition <= STRUCTURE_FAILED_CONDITION_PCT` and `enablingTool = failed ? 'repair_structure' : 'manage_storage'`. `flowerCoolingGate` also fails when the linked infrastructure asset is `failed`. An inspection-failed cooler at condition 30 therefore reads `failed: false` in the observation while `hold_flowers` returns `COOLING_REQUIRED` with `repair_structure`.

**Fix (exact).** Reuse `flowerCoolingGate(state, structure.id)` in `buildObservation` for both `failed` and `enablingTool`, and use `failedStorageSpoilageFactor(state, structure.id)` for the published `spoilageFactor`.

**Regression scenarios.**
- Positive: an asset-failed cooler at condition 30 reports `failed: true`, `enablingTool: 'repair_structure'` and `spoilageFactor: 1.25`.
- Negative: a healthy cooler with no failed asset still reports `failed: false` and `enablingTool: 'manage_storage'`.

---

## FC-L3 — Observation omits nights-held and per-lot spoilage (Low)

**Where.** `src/farmbench/engine/observe.ts` `flowerCooler` view reports held/remaining bunches, condition, setpoints and `spoilageFactor` but no `nightsHeld`; `src/farmbench/tools/registry/observability.ts` `get_storage_status` `flowerLots` rows carry grade, vase life and setpoints but no `storageStructureId` and no nights held.

**Fix (exact).** Add `nightsHeld = currentOrdinal - (storedYearIndex*365 + storedDay)` on the observation's cooler view (and per lot) and add `storageStructureId` to the `flowerLots` rows in `get_storage_status`.

**Regression scenarios.**
- Positive: after two Night passes the observation shows `nightsHeld: 2`; after `hold_flowers` the storage readout shows the cooler id.
- Negative: a lot held for zero nights reports `nightsHeld: 0` (no negative values).
