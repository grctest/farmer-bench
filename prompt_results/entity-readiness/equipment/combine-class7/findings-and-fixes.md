# Findings and fixes - combine (used class 7)

Severity ladder: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

No Critical or High finding was established from source. Two Medium and three Low findings follow.

(Enhancement pass: the statement above is kept as the original wrote it; one High finding, NEW-01, was added after re-verification, so the current file contains one High, two Medium and three Low findings.)

---

## C7-F01 - Grain tank is not reconciled when an onboard lot leaves by a non-unload path

- **Severity**: Medium
- **Location**: increment `src/farmbench/engine/crop-completion-harvest.ts:1586`; decrement `src/farmbench/tools/registry/machinery-logistics.ts:724`; gate `src/farmbench/engine/scheduler/machine-capability.ts:316-329`.
- **What the prompt claims**: the combine holds 350 bu before unloading, and a full tank gates the pass with an actionable `unload_grain`.
- **What current source does**: `grainTankBu` has exactly two writers - the harvest increment and the `unload_grain` decrement. If the harvest lot (`L-<order>`) is sold or hauled before it is unloaded, the lot leaves inventory but the tank stays full, so later harvests are refused `GRAIN_TANK_FULL` for grain that no longer exists.
- **Why it matters**: an agent that sells directly from the field gets permanently blocked from harvesting, which is hidden state and a harvest-year blocker in the worst case.
- **Exact fix**: in the sale/haul completion paths, decrement `grainTankBu` for the removed lot (or derive the tank from onboard harvest lots rather than a counter). Prefer deriving: `grainTankBu = sum(quantity of L-<harvest order> lots with no storageStructureId)` in `machine-capability.ts`.
- **Positive regression scenario**: harvest into the tank, sell the lot via `sell_spot`, then harvest again - the second harvest is admitted.
- **Negative regression scenario**: harvest into the tank without unloading or selling - the next harvest is still refused `GRAIN_TANK_FULL`.
- **Re-verified**: `src/farmbench/engine/crop-completion-harvest.ts:1577-1592` (increment) and `src/farmbench/tools/registry/machinery-logistics.ts:716-725` (decrement) remain the only post-mint writers; `haul_load` (`src/farmbench/tools/registry/logistics.ts:939-1024`) and the spot-sale path accept an unstored `bu` lot, and the gate is `src/farmbench/engine/scheduler/machine-capability.ts:318-328` (source-verified).
- **Fix assessment**: Valid as written. Deriving from onboard lots is the right target; extend the regression matrix to `haul_load` and to a spot sale with `scheduleHaul=true`, not only a direct `sell_spot`.

---

## C7-F02 - Grain tank level and capacity are not published in machinery status

- **Severity**: Medium
- **Location**: `src/farmbench/tools/registry/machinery.ts:685-812` (`get_machinery_status` map).
- **What the prompt claims**: `get_machinery_status` shows the 350 bu tank.
- **What current source does**: the status map publishes `fuelTankL`, `fuelCapacityL`, `payloadTons`, `configure` and `combineSettings`, but not `grainTankBu` or `grainTankCapacityBu`. The agent only sees the level in the `GRAIN_TANK_FULL` refusal data.
- **Why it matters**: the agent cannot plan an unload before wasting a pass, and cannot see how much is onboard.
- **Exact fix**: add `grainTankBu: machine.grainTankBu ?? null` and `grainTankCapacityBu: machine.grainTankCapacityBu ?? null` to the status map.
- **Positive regression scenario**: status after a harvest shows the onboard bushels and capacity.
- **Negative regression scenario**: a non-combine machine reports both as null and is unchanged.
- **Re-verified**: `src/farmbench/tools/registry/machinery.ts:685-811` still omits both fields; they are written only at machine mint (`:1208-1211`, `:1855-1858`) and by harvest/unload (source-verified).
- **Fix assessment**: Valid as written.

---

## C7-F03 - Cold-season wear multiplier is 4, not the prompt's 2

- **Severity**: Low
- **Location**: `src/farmbench/engine/machinery.ts:181` (`COLD_WEAR_MULTIPLIER = 4`); `src/farmbench/engine/machinery-system.ts:449-451`.
- **What the prompt claims**: cold-season `wearFactor` 2 versus warm 0.5.
- **What current source does**: `wearFactor = (freezing ? 4 : 0.5) * (1 + fuelQualityUpliftPct)`. The warm factor matches; the cold factor is 4.
- **Why it matters**: cold work wears eight times faster than warm work, not four; an agent planning winter work is under-warned by the prompt.
- **Exact fix**: update the prompt/lat text to cite `COLD_WEAR_MULTIPLIER` (4), or change the constant if 2 was intended.
- **Positive regression scenario**: a freezing pass produces `appliedWearMultiplier` 4 in status.
- **Negative regression scenario**: a warm pass produces 0.5.
- **Re-verified**: `COLD_WEAR_MULTIPLIER = 4` (`src/farmbench/engine/machinery.ts:181`), consumed at `src/farmbench/engine/machinery-system.ts:450` (source-verified).
- **Fix assessment**: Needs improvement. The constant is shared by `src/farmbench/tools/registry/inputs.ts:1005` and `src/farmbench/tools/livestock/registry-livestock.ts:1804`; changing it to 2 would silently halve cold wear for tillage inputs and milking parlours. Correct the prompt/lat text to 4 unless all three consumers are intentionally re-tuned together with tests.

---

## C7-F04 - No hard 6-exposure annual cap on cold exposure

- **Severity**: Low
- **Location**: `src/farmbench/engine/machinery-system.ts:2574-2593`.
- **What the prompt claims**: cold exposure may take up to 8% per night for at most 6 exposures a year.
- **What current source does**: the per-night loss is `baseLoss * max(0.1, 1/(1+count*0.25))`; there is no cap at 6. It decays toward 10% of base but keeps charging.
- **Why it matters**: an agent that never lays up loses more than the prompt's mental model implies across a long winter.
- **Exact fix**: clamp `coldExposureCount` at 6 (skip further charges) in `applyMachineColdExposure`, or update the prompt to describe the decay.
- **Positive regression scenario**: the seventh freezing night charges no further condition loss.
- **Negative regression scenario**: the first six nights charge as today.
- **Re-verified**: `src/farmbench/engine/machinery-system.ts:2574-2592` increments `coldExposureCount` with no annual cap; the 8% per-night ceiling is `src/farmbench/engine/machinery.ts:1537-1541` (source-verified).
- **Fix assessment**: Valid. The same fix is reported by C9-F05, CH-06 and other cold-exposure reports; apply it once in `applyMachineColdExposure` and keep the "laid-up machine takes zero loss" regression.

---

## C7-F05 - `validateMachine` is private

- **Severity**: Low
- **Location**: `src/farmbench/catalog/equipment.ts:227`.
- **What the prompt claims**: verify `#validateMachine`.
- **What current source does**: it is a module-private function called by `parseEquipmentCatalog`; it is not exported, so the wiki-style symbol link cannot resolve it.
- **Why it matters**: citation drift only; the validation runs.
- **Exact fix**: export the function or change the prompt to cite `parseEquipmentCatalog`.
- **Positive regression scenario**: `parseEquipmentCatalog` still throws on a bad machine.
- **Negative regression scenario**: a valid catalog still loads.
- **Re-verified**: `validateMachine` is a private `function` at `src/farmbench/catalog/equipment.ts:227`, called from `parseEquipmentCatalog` at `:203` (source-verified).
- **Fix assessment**: Valid (export it or fix the prompt citation).

---

## New findings (enhancement pass)

### NEW-01 (High) - Partial `unload_grain` moves whole lots but decrements only the requested bushels

- **Severity**: High
- **Evidence class**: source-verified
- **Location**: `src/farmbench/tools/registry/machinery-logistics.ts:654-724` (lot loop `:702-708`, tank write `:722-725`); `bushels` admission `src/farmbench/tools/input-schema-fallbacks.ts:928` (`COMMON_TOOL_ARG_KEYS` includes `bushels`).
- **What current source does**: `bushels` is a validated provider-admitted argument (`machinery-logistics.ts:638-654`). The unload loop binds whole lots to the destination (`movedBu += lot.quantity`, `:704-708`) but writes `grainTankBu: max(0, held - min(movedBu, requested))` (`:722-725`). When `requested` is smaller than the first onboard lot, the entire lot moves into the bin while `lot.quantity - requested` bushels stay counted in the tank with no onboard lot behind them.
- **Why it matters**: after one partial unload the tank can never be cleared. Later unloads return `NO_GRAIN_TO_UNLOAD` (`:695-701`) because the lots are already stored, while the capability gate keeps refusing harvest at `grainTankBu >= grainTankCapacityBu` (`src/farmbench/engine/scheduler/machine-capability.ts:318-328`). The harvest buffer is permanently reduced, and a 1 bu partial unload on a full tank effectively bricks the machine until it is sold.
- **Exact fix**: split the lot at `requested` (bind only the moved quantity and leave the remainder onboard), or decrement the tank by `movedBu` instead of `min(movedBu, requested)`; then derive the tank from onboard lots in one authority so the counter cannot drift.
- **Positive regression scenario**: harvest 350 bu into one lot, `unload_grain {bushels: 100}` into a roomy bin -> 100 bu stored, tank 250, and a second unload of the remaining 250 succeeds.
- **Negative regression scenario**: `unload_grain` with no `bushels` still moves the whole lot and leaves the tank at 0; `unload_grain {bushels: 351}` on the 350 bu tank still returns `GRAIN_TANK_EMPTY` without mutation.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| C7-F01 | Confirmed - same two-writer tank, same gate; sale and `haul_load` still bypass the decrement |
| C7-F02 | Confirmed - status map still omits `grainTankBu`/`grainTankCapacityBu` |
| C7-F03 | Confirmed - `COLD_WEAR_MULTIPLIER` is still 4; fix widened to name the other two consumers |
| C7-F04 | Confirmed - decaying loss, no six-exposure annual cap |
| C7-F05 | Confirmed - `validateMachine` remains module-private |
| NEW-01 | New - partial unload leaves a permanent stale grain tank (High) |

Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new.
