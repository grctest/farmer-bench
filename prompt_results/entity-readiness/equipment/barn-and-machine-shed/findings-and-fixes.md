# Findings and fixes: Barn / machine shed

Counts: **Critical 0 · High 0 · Medium 2 · Low 4** (2 original Low + 2 new Low from the enhancement pass).

---

## BS-01 - Storm damage spares laid-up machines without rechecking the shed

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage`
  (line 1393).
- **Re-verified:** `if (machine.laidUp === true) return machine;` is still the first check
  (`infrastructure-assets.ts:1393`); `layUpCoverActive` is consumed only by the cold-exposure
  path (`machinery-system.ts:2563`), never by the storm path. (source-verified)
- **Why it matters:** any machine with `laidUp === true` is skipped before shed condition is
  consulted. A machine "sheltered" in a machine shed that has been destroyed (or that never
  covered it this year) is still immune to storm write-down. This is the open BS-01 caveat
  and a hidden-state advantage.
- **Fix:** replace `if (machine.laidUp === true) return machine;` with a check that the
  machine's `layUpStructureId` still exists and `layUpCoverActive` holds; otherwise damage it.
- **Improved fix:** `layUpCoverActive` is module-private in `machinery-system.ts`, which already
  imports `infrastructure-assets.ts`; exporting it back into the storm path would create an
  import cycle. Either pass the sheltered machine ids from the event driver (`events.ts`) or move
  the cover predicate into a shared module both systems import. Keep the legacy
  no-`layUpStructureId` exemption only for stamps from the current year.
- **Positive regression:** destroy the shed, then a storm must damage the laid-up machine.
- **Negative regression:** a laid-up machine under a sound shed is still spared.

## BS-02 - A failed machine shed is charged as lost animal housing

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead`
  (1141-1147), consumed at `src/farmbench/tools/registry/housing.ts` (384-394).
- **Re-verified:** the filter still matches `structure.id === 'barn' || structure.id ===
  'machine_shed'` (`infrastructure-assets.ts:1141-1147`) and is consumed through `Math.max` at
  `housing.ts:384-387`. (source-verified)
- **Why it matters:** the filter matches `structure.id === 'barn' || structure.id ===
  'machine_shed'`. A machine shed has no animal capacity, yet its failure removes 20 head
  of barn housing. The `Math.max` against infrastructure barns does not prevent this
  cross-structure charge.
- **Fix:** count only `barn` in `barnCapacityLossHead`, leaving the shed to the lay-up path.
- **Improved fix:** also replace the `Math.max` with a sum of the two physical seams:
  `failedInfrastructureCount(state, 'barn') + (openingBarnFailed ? 1 : 0)`. `Math.max` is only
  correct if both seams describe the same building, but the opening barn is never an
  infrastructure asset (BS-04) and `build_structure` refuses a second `barn` structure
  (`structures.ts:440-446`), so a registered `barn` asset is a different barn. This one change
  fixes both the shed over-charge here and the two-barn under-charge in NEW-01. No other report's
  fix consumes `barnCapacityLossHead`; the only caller is `housing.ts`.
- **Positive regression:** failing the machine shed leaves barn head capacity unchanged.
- **Negative regression:** failing the barn still removes exactly 20 head once.

## BS-03 - Farm-wide storm write-down hits every structure, not the exposed ones

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
  (1261-1273).
- **Re-verified:** the event driver calls this with `assetIds` but no `structureIds` and no
  `fieldId` (`events.ts:1183-1189`), so `targets.size === 0`, the field filter is skipped and
  every structure is damaged (`infrastructure-assets.ts:1261-1273`). (source-verified)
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
- **Re-verified:** neither opening structure carries an `infrastructureAssetId`
  (`scenario.ts:119-135`), and `OPENING_INFRASTRUCTURE` registers only `grain_bin` and `silo`
  (`scenario.ts:195-201`). (source-verified)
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

## New findings (enhancement pass)

## NEW-01 - Two failed physical barns collapse to one 20-head loss

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/housing.ts` (384-394);
  `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead` (1141-1147).
- **Why it matters:** `failedBarns = Math.max(failedInfrastructureCount(state, 'barn'),
  barnCapacityLossHead(state))` returns at most 1 when the opening barn and a registered `barn`
  asset are both failed, so the second physical barn's 20-head loss is never charged. Only one
  `barn` structure can exist (`structures.ts:440-446`), so the asset seam is a different
  building, not a duplicate of the opening barn. The same expression also over-charges when a
  machine shed fails (BS-02).
- **Fix:** `const failedBarns = failedInfrastructureCount(state, 'barn') + (openingBarnFailed ?
  1 : 0);` with `openingBarnFailed` computed from `structureProvidesService` on the `barn`
  structure.
- **Positive regression:** opening barn failed and one registered `barn` asset failed -> 40 head
  of usable capacity is lost.
- **Negative regression:** one failed barn -> 20 head; a failed `machine_shed` -> 0 head.

## NEW-02 - Storm damage silently clears paid flood protection

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
  (1286); `#protectAssetsFromFlood` (1569-1634); `#SANDBAGGING_COST_CENTS` (157).
- **Why it matters:** a storm writes `floodProtected: false` on every damaged structure, even
  though the 25,000 c protection was bought for a flood window. No notice or refund is posted,
  and `floodProtectedThroughDay`/`floodProtectedYearIndex` stay behind as stale fields. If the
  intent is that a storm destroys sandbags, that rule is undocumented and invisible to the
  agent.
- **Fix:** preserve the protection stamp on storm damage, or clear it deliberately with a notice
  and remove the through-day fields; do not leave the stamp half-cleared.
- **Positive regression:** a protected barn hit by hail keeps `floodProtected` until the flood
  window is consumed.
- **Negative regression:** a flood-exposure night still consumes the stamp and damages the
  unprotected structure.

## Enhancement pass summary

- BS-01 - Confirmed (Medium). Re-verified at `infrastructure-assets.ts:1393`; improved fix notes
  the import-cycle constraint.
- BS-02 - Confirmed (Medium). Re-verified at `infrastructure-assets.ts:1141-1147` /
  `housing.ts:384-394`; improved fix also removes the `Math.max` seam collapse.
- BS-03 - Confirmed (Low). Re-verified; the event driver passes no structure targets.
- BS-04 - Confirmed (Low). Re-verified; opening structures have no asset link.
- NEW-01 - New (Low), two failed barns under-charged.
- NEW-02 - New (Low), storm clears paid flood protection.
- Counts: confirmed 4, corrected 0, invalidated 0, new 2.
- Shared-issue note: NEW-01 is the same `Math.max` seam as BS-02 and should be fixed with it.
  NEW-02 touches only the structure damage path in `infrastructure-assets.ts`.

