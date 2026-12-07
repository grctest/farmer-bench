# Findings and fixes - combine (used class 7)

Severity ladder: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

No Critical or High finding was established from source. Two Medium and three Low findings follow.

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

## Prior-audit items re-checked

- COMMON-08 (lay-up silent no-op): **Resolved** - `lay_up_machine` returns `NO_COVERED_STORAGE`/`SHED_FAILED` and posts 8,500 c (`machinery-logistics.ts:1441-1529`).
- F-EQ-02 (odometer realism-only): **Resolved** - `applyMachineOdometer` runs in the unconditional pass (`machinery-system.ts:674`).
- Rotor-loss notice-only: **Resolved** - `applyCombineLoss` writes lot quantity/value (`machinery-system.ts:1522-1533`) and the harvest path applies `combineLossFromSettings` (`crop-completion-harvest.ts:832`).
