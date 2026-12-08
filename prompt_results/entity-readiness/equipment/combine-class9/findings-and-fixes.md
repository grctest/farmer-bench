# Findings and fixes - combine (class 9)

Severity ladder: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

No Critical or High finding was established from source. Two Medium and three Low findings follow.

(Enhancement pass: the statement above is kept as the original wrote it; one High finding, NEW-01, was added after re-verification, so the current file contains one High, two Medium and three Low findings.)

---

## C9-F01 - Grain tank not reconciled when an onboard lot leaves by a non-unload path

- **Severity**: Medium
- **Location**: `src/farmbench/engine/crop-completion-harvest.ts:1586`; `src/farmbench/tools/registry/machinery-logistics.ts:724`; `src/farmbench/engine/scheduler/machine-capability.ts:316-329`.
- **What the prompt claims**: the combine holds 420 bu before unloading and a full tank gates the pass.
- **What current source does**: `grainTankBu` is written only by harvest (increment) and `unload_grain` (decrement). Selling or hauling the harvest lot directly leaves the tank full.
- **Why it matters**: a 420 bu stale tank blocks more harvest work than the class-7 tank, and the block is invisible.
- **Exact fix**: derive the tank from onboard harvest lots, or decrement it in the sale/haul completion path.
- **Positive regression scenario**: harvest, sell the lot, harvest again - admitted.
- **Negative regression scenario**: harvest without unloading/selling - still refused `GRAIN_TANK_FULL`.
- **Re-verified**: the shared writers remain `src/farmbench/engine/crop-completion-harvest.ts:1577-1592` and `src/farmbench/tools/registry/machinery-logistics.ts:716-725`; `haul_load` (`src/farmbench/tools/registry/logistics.ts:939-1024`) accepts an unstored `bu` lot; the gate is `src/farmbench/engine/scheduler/machine-capability.ts:318-328` (source-verified). This is the same root cause as C7-F01 in the sibling class-7 report; C7-F01 is the canonical ID for a registry-wide fix.
- **Fix assessment**: Valid as written. Derive the tank in one authority; if the fleet-wide fix lands, this report needs no separate patch.

---

## C9-F02 - Grain tank level and capacity absent from machinery status

- **Severity**: Medium
- **Location**: `src/farmbench/tools/registry/machinery.ts:685-812`.
- **What the prompt claims**: `get_machinery_status` shows the 420 bu tank.
- **What current source does**: the status map publishes fuel and payload but not `grainTankBu`/`grainTankCapacityBu`.
- **Why it matters**: the agent cannot plan an unload and discovers the tank only at refusal.
- **Exact fix**: add both fields to the status map.
- **Positive regression scenario**: status after harvest shows onboard bushels and capacity.
- **Negative regression scenario**: non-combine machines report null.
- **Re-verified**: `src/farmbench/tools/registry/machinery.ts:685-811`; the fields exist only at mint (`:1208-1211`, `:1855-1858`) (source-verified).
- **Fix assessment**: Valid as written.

---

## C9-F03 - T2 tier requires an `equipment_training` certificate

- **Severity**: Low
- **Location**: `src/farmbench/engine/equipment-acquisition.ts:38-50`; `src/farmbench/tools/registry/machinery.ts:842-854`.
- **What the prompt claims**: the prompt lists certifications only among generic reachability prerequisites.
- **What current source does**: `machineTierAllowedFor` refuses a T2 purchase unless a worker has `equipment_training` or `operatorQualifiedTiers` includes T2; refusal is `TIER_NOT_QUALIFIED` with `enablingTool: manage_workforce`.
- **Why it matters**: the class-9 cannot be acquired on day 1 without a certification step; an agent that ignores it loses harvest time.
- **Exact fix**: none to source (it is intended); make the prerequisite explicit in the prompt/lat docs.
- **Positive regression scenario**: after `manage_workforce {action:'certify', certification:'equipment_training'}` the buy succeeds.
- **Negative regression scenario**: without the certificate the buy returns `TIER_NOT_QUALIFIED`.
- **Re-verified**: `machineTierAllowedFor` (`src/farmbench/engine/equipment-acquisition.ts:38-50`) reads persisted worker certifications; the `buy_machine` refusal is `src/farmbench/tools/registry/machinery.ts:842-854` (source-verified). The class-9 row is T2 (`src/farmbench/catalog/data/equipment.json:226`) and absent from the starting fleet (only the machines-array entry at `:223`).
- **Fix assessment**: Valid - documentation only; no code change.

---

## C9-F04 - Cold-season wear multiplier is 4, not 2

- **Severity**: Low
- **Location**: `src/farmbench/engine/machinery.ts:181`; `src/farmbench/engine/machinery-system.ts:449-451`.
- **What the prompt claims**: cold `wearFactor` 2 vs warm 0.5.
- **What current source does**: `(freezing ? 4 : 0.5) * (1 + fuelQualityUpliftPct)`.
- **Why it matters**: cold work wears eight times warm, not four.
- **Exact fix**: update the prompt text to `COLD_WEAR_MULTIPLIER` or change the constant.
- **Positive regression scenario**: freezing pass reports multiplier 4.
- **Negative regression scenario**: warm pass reports 0.5.
- **Re-verified**: `COLD_WEAR_MULTIPLIER = 4` (`src/farmbench/engine/machinery.ts:181`) consumed at `src/farmbench/engine/machinery-system.ts:450` (source-verified).
- **Fix assessment**: Needs improvement. The constant is also consumed by `src/farmbench/tools/registry/inputs.ts:1005` and `src/farmbench/tools/livestock/registry-livestock.ts:1804`; prefer correcting the prompt/lat text, and only change the constant with all three consumers re-tested.

---

## C9-F05 - No hard 6-exposure annual cap on cold exposure

- **Severity**: Low
- **Location**: `src/farmbench/engine/machinery-system.ts:2574-2593`.
- **What the prompt claims**: up to 8%/night for at most 6 exposures a year.
- **What current source does**: a decaying multiplier with no cap at 6.
- **Why it matters**: an unstored machine loses more across a long winter than the prompt implies.
- **Exact fix**: clamp `coldExposureCount` at 6, or update the prompt.
- **Positive regression scenario**: the seventh freezing night charges nothing.
- **Negative regression scenario**: the first six charge as today.
- **Re-verified**: `src/farmbench/engine/machinery-system.ts:2574-2592`; 8% ceiling `src/farmbench/engine/machinery.ts:1537-1541` (source-verified).
- **Fix assessment**: Valid. Shared with C7-F04 and CH-06; fix once centrally.

---

## New findings (enhancement pass)

### NEW-01 (High) - Partial `unload_grain` moves whole lots but decrements only the requested bushels

- **Severity**: High
- **Evidence class**: source-verified
- **Location**: `src/farmbench/tools/registry/machinery-logistics.ts:654-724` (lot loop `:702-708`, tank write `:722-725`); `bushels` admission `src/farmbench/tools/input-schema-fallbacks.ts:928`.
- **What current source does**: `bushels` is a validated provider-admitted argument. The unload loop binds whole lots to the destination (`movedBu += lot.quantity`) but writes `grainTankBu: max(0, held - min(movedBu, requested))`. A request smaller than the first onboard lot moves the entire lot into the bin while `lot.quantity - requested` bushels remain counted in the tank with no onboard lot behind them.
- **Why it matters**: after one partial unload the tank can never be cleared - later unloads return `NO_GRAIN_TO_UNLOAD` while the capability gate keeps refusing harvest at `grainTankBu >= grainTankCapacityBu` (`src/farmbench/engine/scheduler/machine-capability.ts:318-328`). On the 420 bu tank a 1 bu partial unload effectively bricks the machine until it is sold.
- **Exact fix**: split the lot at `requested` (leave the remainder onboard), or decrement by `movedBu`; then derive the tank from onboard lots in one authority.
- **Positive regression scenario**: harvest 420 bu into one lot, `unload_grain {bushels: 100}` into a roomy bin -> 100 bu stored, tank 320, second unload of 320 succeeds.
- **Negative regression scenario**: `unload_grain` without `bushels` drains the lot and the tank; `unload_grain {bushels: 421}` on the 420 bu tank still returns `GRAIN_TANK_EMPTY` without mutation (the only case covered by `tests/unit/entity-readiness/equipment-combine-class9.test.ts:339-348`).

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| C9-F01 | Confirmed - same two-writer tank as C7-F01; canonical ID C7-F01 |
| C9-F02 | Confirmed - status map still omits grain-tank fields |
| C9-F03 | Confirmed - T2 certificate gate still live; docs-only fix |
| C9-F04 | Confirmed - shared `COLD_WEAR_MULTIPLIER = 4` |
| C9-F05 | Confirmed - no six-exposure cap |
| NEW-01 | New - partial unload leaves a permanent stale grain tank (High) |

Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new.
