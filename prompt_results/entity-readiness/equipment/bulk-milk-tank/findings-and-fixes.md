# Findings and fixes — the bulk milk tank (`bulk_tank`)

Ranked Critical / High / Medium / Low. Every finding names the exact current source authority to change and a paired positive and negative regression scenario. All findings are **source-verified** from current `src/`; none is runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| BT-HEADROOM-OBS | Medium | Open | Tank fill/headroom absent from the primary observation and `get_dairy_status` |
| BT-REPAIR-ACCEPTS-MILK | Medium | Open | Collect selects an out-of-service/grounded tank and can still accept milk |
| BT-USED-NAV | Medium | Open (recomputed) | Used purchase is minted at ~52% of its price (deliberate anti-flip haircut) |

---

## BT-HEADROOM-OBS — Tank fill/headroom absent from the primary observation

**Severity:** Medium  **Status:** Open  **Evidence class:** source-verified

**Claim.** The agent can read temperature, cooler capacity and graded dump share, but neither `buildObservation` nor `manage_dairy action=get_dairy_status` reports the tank's filled litres, capacity or free headroom. The only way to learn occupancy is to attempt `manage_livestock action=collect` and read the `TANK_FULL` rejection (`usedL`, `capacityL`, `requiredL`), which is a reactive rather than a grounding path. Pickup timing therefore cannot be planned from observation alone.

**Source evidence.**
- `src/farmbench/engine/observe.ts#buildObservation` builds `quality.dairyTanks` at lines 350–356 with only `{herdId, tankTempC}`; `qualityDetail.dairy` at lines 598–606 adds only `sccScore`.
- `src/farmbench/tools/registry/animal-care.ts#manageDairy` `get_dairy_status` (lines 2301–2340) publishes `tankTempC`, `cooler`, `requiredCapacityCPerTick`, `dumpShare`, hold/SCC/milking state — no occupancy or headroom.
- The live capacity authority exists but is only consumed on the collect gate: `src/farmbench/engine/dairy-operations.ts#bulkTankOccupancyLitres` (line 550), `BULK_TANK_CAPACITY_L` (line 524), `src/farmbench/tools/livestock/registry-livestock.ts#collect` capacity gate (lines 1559–1583), `src/farmbench/tools/registry/animal-care.ts#bindTank` (line 2005).

**Fix.** `src/farmbench/engine/observe.ts#buildObservation` — in `quality.dairyTanks` and `qualityDetail.dairy`, add `usedL: bulkTankOccupancyLitres({lots: state.inventory, herds: state.livestock})`, `capacityL` from the bound tank's `milkCapacityL` (fall back to `BULK_TANK_CAPACITY_L` when a delivered tank is bound but unmapped), and `headroomL = max(0, capacityL - usedL)`. Mirror the same three fields into `src/farmbench/tools/registry/animal-care.ts#manageDairy` `get_dairy_status`. Import `bulkTankOccupancyLitres` and `BULK_TANK_CAPACITY_L` from `dairy-operations.ts`. No new state is written; this is an observation-only projection over persisted milk lots and herd buckets.

**Regression scenarios.**
- Positive: With a herd holding 1,000 L and a 2,000 L tank bound, the observation and `get_dairy_status` both report `usedL≈1000`, `capacityL=2000`, `headroomL≈1000`, and the numbers reconcile exactly with the sale-path occupancy from `bulkTankOccupancyLitres`.
- Negative: An empty tank reports full `headroomL=capacityL`; selling or dumping one litre reduces occupancy once and increases headroom once; an over-full state reports `headroomL=0` without a negative value.

---

## BT-REPAIR-ACCEPTS-MILK — Collect selects an out-of-service/grounded tank

**Severity:** Medium  **Status:** Open  **Evidence class:** source-verified

**Claim.** The prompt requires that "a tank under repair cannot accept or cool milk". Cooling is correctly disabled while the tank is `outOfService` (`bulkTankServiceable` returns false → `bulkTankCoolerCapacityCPerTick` returns 0), but the collect path's fallback tank selection requires only `machineDelivered` plus a `milkCapacityL` stamp. A bound tank that has since gone `outOfService` (repair downtime) or below `GROUNDED_CONDITION` is still selected, so a collect can book milk into a tank that cannot cool it. The milk then warms on the next ticks and may dump — a recoverable but avoidable loss the agent is not told about at collect time.

**Source evidence.**
- `src/farmbench/tools/livestock/registry-livestock.ts#collect` lines 1544–1558: `boundTank` is taken from `herd.tankMachineId` with no serviceability test; the fallback `find` checks only `equipmentId === 'bulk_tank' && machineDelivered(...)`. Lines 1559–1583 gate only on `usedL > tank.milkCapacityL`.
- Contrast `src/farmbench/tools/registry/animal-care.ts#bindTank` (lines 1979–1991), which correctly calls `bulkTankServiceable` and returns `COOLER_UNAVAILABLE`.
- `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable` (line 587) and `#bulkTankCoolerCapacityCPerTick` (line 598) are the shared serviceability authorities.

**Fix.** `src/farmbench/tools/livestock/registry-livestock.ts#collect` — after resolving `tank`, require `bulkTankServiceable(tank, state.clock.yearIndex, state.clock.day)` before accepting the collect; otherwise return `COOLER_UNAVAILABLE` with `{herdId, machineId: tank.machineId, enablingTool: 'repair_machine'}` (and, if grounded, an `enablingTool` of `repair_machine`/`schedule_maintenance`). Apply to both the bound and fallback selection branches. This closes the loop with `bind_tank` and with the prompt's "cannot accept or cool milk" requirement.

**Regression scenarios.**
- Positive: A delivered, serviceable 2,000 L tank accepts a collect and books a saleable milk lot as today.
- Negative: With the bound tank `outOfService` (readyTick in the future) or condition < 40, `collect` returns `COOLER_UNAVAILABLE`, books no lot, changes no milk inventory and no cash; `repair_machine` clears the state and a retry succeeds without double-posting.

---

## BT-USED-NAV — Used purchase is minted at ~52% of its price

**Severity:** Medium  **Status:** Open (recomputed from the prior BT-USED-NAV lead)  **Evidence class:** source-verified arithmetic

**Claim.** A used unit costs 1,100,000¢ but is minted at condition 58 / 2,000 h with `resaleValueCents = realisticResaleValueCents(...)`. With the tank-specific acquisition date stamped, age is 0 at purchase, so the mint is `2,200,000 × 0.58 × (1 − 0.40 hours wear − 0 age) × 0.75 haircut = 574,200¢` — about 52% of the price paid. Buyer NAV drops ~525,800¢ at acquisition. This is a deliberate anti-flip design (`transaction-friction.ts#appraisalResaleCents` comment: "the machine starts underwater, which is what defeats the equipment-flipping attempt"), not state corruption, but it means a used-tank strategy begins with a large immediate NAV discount and economic viability cannot be read off the price tag.

**Source evidence.**
- `src/farmbench/tools/registry/machinery.ts#buyMachine` handler lines 1162–1196 (used mint calls `realisticResaleValueCents` and stamps `acquisitionYearIndex`/`acquisitionDay` for `bulk_tank`).
- `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (line 580) → `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (line 122): `wear = min(0.6, hours/5000)`, `aging = min(0.4, ageYears×0.05)`, haircut `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (machinery.ts line 1897).
- `src/farmbench/engine/machinery.ts#machineAgeYearsAt` (line 1859) returns 0 for a same-day acquisition date.
- Prior report estimated ~478,500¢ using a 0.10 age term; current source stamps a date and removes that term, so the recomputed figure is 574,200¢.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (or the used-mint call site in `src/farmbench/tools/registry/machinery.ts#buyMachine`): if the product is judged misleading, stamp the used unit's opening NAV at the price actually paid (set `fullConditionValueCents`/`resaleValueCents` from `costCents` at acquisition) and let wear/age/haircut accrue from the first resale onward, while keeping the anti-flip floor on immediate resale through `auctionSettlement`/the sale gate. This is a design decision: the present behavior is intentional, so the fix is conditional on accepting a smaller anti-flip penalty.

**Regression scenarios.**
- Positive: Buying a used unit at 1,100,000¢ and selling it immediately reconciles to NAV once with no double haircut, and a new-vs-used NAV comparison shows a disclosed, explainable discount.
- Negative: A used purchase followed by an immediate sale must never realize more than the minted NAV (no money mint); the opening NAV delta equals (minted basis − price paid) exactly once and survives the next tick.

---

## Resolved since prior audit (do not re-report as open)

Re-derived from current source; these correct earlier leads and the prompt's "Current implementation notes (post-remediation)".

| Prior item | Current status | Source evidence |
|---|---|---|
| BT-COLD-CAP — no annual cap on cold-exposure condition loss | **Resolved.** `applyMachineColdExposure` stops charging once `exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (6), and `machineColdExposureLossPct` caps at 8%/night. | `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` lines 2643, 2645; `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` line 1609, `#machineColdExposureLossPct` line 1615. |
| COMMON-06 — `recommendationId` absent from closed `buy_machine` schema | **Resolved.** `fallbackArgKeysFor` admits it with the snake_case alias normalized. | `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` lines 1365–1375. |
| COMMON-08 — lay-up a silent Night no-op | **Resolved.** `lay_up_machine` is provider-visible with `NO_COVERED_STORAGE`/`SHED_FAILED` codes and one 8,500¢ ledger line; Night `applyMachineLayUp` persists lay-up across the year boundary. | `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` line 1520; `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` line 2442. |
| "Invariants only at effect/tick boundaries" | **Resolved.** `assertStateInvariants` runs on post-invoke dispatcher state and on every `runTick`. | `src/farmbench/runner/dispatcher.ts` line 1620; `src/farmbench/engine/tick.ts#runTick` line 117. |
| F-EQ-02 — odometer live only in realism ruleset | **Resolved.** `applyMachineOdometer` runs in the unconditional (every phase) pass. | `src/farmbench/engine/machinery-system.ts` line 671. |
| Thermostat seam unwired | **Resolved.** `CALIBRATION_KINDS` includes `thermostat` (180 d); `bulkTankCoolerCapacityCPerTick` applies a 0.6 capacity factor when lapsed; `calibrate_equipment` restores it. | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` line 47, `#CALIBRATION_INTERVAL_DAYS` line 86; `src/farmbench/engine/dairy-operations.ts#THERMOSTAT_LAPSE_CAPACITY_FACTOR` line 584, `#bulkTankCoolerCapacityCPerTick` line 598; `src/farmbench/tools/registry/machinery-logistics.ts` line 85. |
| BT-USED-NAV exact magnitude | **Revised, not resolved.** Prior 478,500¢ figure is stale: current date stamping yields ~574,200¢; the open finding is retained with the recomputed number. | See BT-USED-NAV above. |
