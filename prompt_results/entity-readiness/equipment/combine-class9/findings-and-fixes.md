# Findings and fixes - combine (class 9)

Severity ladder: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

No Critical or High finding was established from source. Two Medium and three Low findings follow.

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

## Prior-audit items re-checked

- COMMON-08 lay-up: **Resolved**.
- F-EQ-02 odometer: **Resolved**.
- Acquisition-tank and rotor-loss notice-only: **Resolved** - catalog fuel stamp fills the 700 L tank (`registry/machinery.ts:1212`) and `applyCombineLoss` writes lot value.
