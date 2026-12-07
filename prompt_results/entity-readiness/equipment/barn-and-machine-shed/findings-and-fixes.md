# Findings and fixes: Barn / machine shed

Counts: **Critical 0 · High 0 · Medium 2 · Low 2**.

---

## BS-01 - Storm damage spares laid-up machines without rechecking the shed

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage`
  (line 1393).
- **Why it matters:** any machine with `laidUp === true` is skipped before shed condition is
  consulted. A machine "sheltered" in a machine shed that has been destroyed (or that never
  covered it this year) is still immune to storm write-down. This is the open BS-01 caveat
  and a hidden-state advantage.
- **Fix:** replace `if (machine.laidUp === true) return machine;` with a check that the
  machine's `layUpStructureId` still exists and `layUpCoverActive` holds; otherwise damage it.
- **Positive regression:** destroy the shed, then a storm must damage the laid-up machine.
- **Negative regression:** a laid-up machine under a sound shed is still spared.

## BS-02 - A failed machine shed is charged as lost animal housing

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead`
  (1141-1147), consumed at `src/farmbench/tools/registry/housing.ts` (384-394).
- **Why it matters:** the filter matches `structure.id === 'barn' || structure.id ===
  'machine_shed'`. A machine shed has no animal capacity, yet its failure removes 20 head
  of barn housing. The `Math.max` against infrastructure barns does not prevent this
  cross-structure charge.
- **Fix:** count only `barn` in `barnCapacityLossHead`, leaving the shed to the lay-up path.
- **Positive regression:** failing the machine shed leaves barn head capacity unchanged.
- **Negative regression:** failing the barn still removes exactly 20 head once.

## BS-03 - Farm-wide storm write-down hits every structure, not the exposed ones

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
  (1261-1273).
- **Why it matters:** when no `structureIds` and no `fieldId` are supplied, the target set is
  empty and the field filter is skipped, so every structure (barn, shed, grain bin, fuel
  tank, water system, fence) takes the same damage for one event. It may be intended as a
  farm-wide storm, but it means a localized hail never spares a covered shed.
- **Fix:** pass explicit exposed structure ids from the event driver, or document the
  farm-wide intent.
- **Positive regression:** a targeted event damages only the named structures.
- **Negative regression:** a farm-wide event still damages all of them.

## BS-04 - Opening barn/shed have no infrastructure asset link

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/scenario.ts#STRUCTURES` (119-135);
  `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` (1185).
- **Why it matters:** the opening `barn`/`machine_shed` are structure rows without
  `infrastructureAssetId`. Infrastructure-level failure/inspection for a `barn` asset is a
  separate seam; without a link, an inspector working the asset list does not see the
  opening structure and vice versa. `barnCapacityLossHead` bridges the structure seam, but
  there is no persisted asset for the opening barn.
- **Fix:** link each opening structure to a corresponding infrastructure asset, or
  document that the two seams are intentionally separate.
- **Positive regression:** a failed `barn` asset and a failed `barn` structure report the
  same capacity loss once.
- **Negative regression:** one physical barn is never charged twice.
