# Findings and fixes — Chisel plow (12 ft)

Severity: Critical / High / Medium / Low. Every finding has an exact location and a positive/negative regression scenario.

## CP-01 — Second purchase of a starting-fleet id is not refused (Medium)

- **Location:** `src/farmbench/tools/registry/machinery.ts:607-610` (`duplicateEquipmentAcquisition`), called from `buy_machine` `:971` and `lease_machine` `:1718`.
- **What the prompt/code claims:** the prompt's caveat COMMON-01 says a second buy of the same equipment id is not refused; the tool description implies duplicate acquisition is guarded.
- **What source does:** if the equipment id is in `starting_fleet`, the helper returns `false` before checking owned machines, so an agent already holding the opening plow can buy a second identical unit.
- **Why it matters:** duplicate capacity/assets can be stacked without a deliberate decision, and the guard is inconsistent between starting-fleet and non-starting-fleet equipment.
- **Fix:** in `duplicateEquipmentAcquisition`, remove the `opened` early return (or only bypass it for the very first acquisition when no owned machine of that id exists). Apply the same check to `lease_machine`.
- **Positive regression:** buy a second `chisel_plow_12ft` while one is owned -> `DUPLICATE_EQUIPMENT`.
- **Negative regression:** buy a different equipment id while the plow is owned -> `OK`.
- **Re-verified:** `duplicateEquipmentAcquisition` still returns false for starting-fleet ids (`machinery.ts:602-614`); call sites are now `machinery.ts:952` (buy) and `:1731` (lease), and `chisel_plow_12ft` is in `starting_fleet` (`equipment.json:1051`). Confirmed Medium; line numbers updated (source-verified).

## CP-02 — Cold-start/cold-exposure stage is not applicable to a tankless implement (Low)

- **Location:** `src/farmbench/engine/machinery-system.ts:2555-2560` (`applyMachineColdExposure`); `:381` cold risk.
- **What the prompt claims:** cold start gives 0.25 failure and exposure loss applies to the plow.
- **What source does:** machines with no `fuelTankL` and no `winterExposureEligible` are skipped; the plow is tankless and not flagged.
- **Why it matters:** the prompt's cold-start assertions cannot be exercised on this entity; only the tractor is exposed.
- **Fix:** either document that implements are exempt (already partly done in `get_machinery_status`) or set `winterExposureEligible` for stored implements if exposure is intended.
- **Positive regression:** a plow with `winterExposureEligible` loses condition on a freezing night.
- **Negative regression:** a tankless, non-eligible plow is unchanged.
- **Re-verified:** the skip is still `if (machine.fuelTankL === undefined && machine.winterExposureEligible !== true) return machine;` (`machinery-system.ts:2557-2562`). Confirmed Low.

## CP-03 — Prompt drift: cold wear multiplier (Low)

- **Location:** `src/farmbench/engine/machinery.ts:181` (`COLD_WEAR_MULTIPLIER = 4`), used at `machinery-system.ts:449-450`.
- **What the prompt claims:** cold-season wearFactor 2 vs 0.5 mild.
- **What source does:** cold = 4 vs mild = 0.5.
- **Why it matters:** documentation/expectation drift for economic tuning.
- **Fix:** correct the prompt/spec text, or adjust the constant if 2 is intended.
- **Positive regression:** a freezing pass applies the documented multiplier.
- **Negative regression:** a mild pass still uses 0.5.
- **Re-verified:** `COLD_WEAR_MULTIPLIER = 4` at `machinery.ts:181`, consumed at `machinery-system.ts:450` and `inputs.ts:1005`. Confirmed Low; shared with the beet and bulk-milk-tank reports.

## CP-04 — No-till refusal omits the enabling tool (Low)

- **Location:** `src/farmbench/tools/registry-work-orders.ts:531-540`.
- **What the prompt claims:** `buildObservation` discloses the next enabling tool.
- **What source does:** `TILLAGE_SYSTEM_CONFLICT` returns `fieldId`, `tillageSystem`, `reason`, but no `enablingTool`.
- **Why it matters:** agent friction recovering from the refusal.
- **Fix:** add `enablingTool: 'set_tillage_system'` to the data payload.
- **Positive regression:** refusal payload contains the enabling tool.
- **Negative regression:** other refusal codes are unchanged.
- **Re-verified:** `TILLAGE_SYSTEM_CONFLICT` still returns `fieldId`, `tillageSystem`, `reason` with no `enablingTool` (`registry-work-orders.ts:531-540`). Confirmed Low.

## CP-05 — No hard six-night cold-exposure cap (Low)

- **Location:** `src/farmbench/engine/machinery-system.ts:2578-2586`.
- **What the prompt claims:** exposure loss capped at 6 nights/year.
- **What source does:** loss decays by `1/(1 + exposureCount*0.25)` with no hard night cap.
- **Why it matters:** a long freeze can charge more than six nights (at decaying amounts).
- **Fix:** add a `coldExposureCount >= 6` guard, or correct the prompt.
- **Positive regression:** the seventh freezing night posts zero loss.
- **Negative regression:** the first six nights are unchanged.
- **Re-verified:** attenuation at `machinery-system.ts:2574-2582` with a 10% floor; no six-night guard. Confirmed Low; shared with the beet and bulk-milk-tank reports.

## New findings (enhancement pass)

## NEW-01 - Two different default speeds for a null catalog speed

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/catalog/data/equipment.json` (chisel_plow_12ft, `working_speed_kph: null`); `src/farmbench/engine/machinery.ts#FALLBACK_TRAVEL_SPEED_KMH` (782); `src/farmbench/tools/registry-work-orders.ts#PUBLISHED_WORK_SPEED_KMH` (373).
- **Why it matters:** the chisel plow publishes no working speed, so travel time uses 8 kph while the work-order planner builds field capacity from 6 kph (`registry-work-orders.ts:964-977`). The prompt's "travel at 8 kph" describes only one of the two seams, and the plow has no `acres_per_hour` to override the plan (equipment.json:312-313), so its planned rate silently depends on the 6 kph default.
- **Fix:** publish `working_speed_kph` (or `acres_per_hour`) on the row, or collapse the two fallbacks into one named constant.
- **Positive regression:** changing either fallback does not change the plow's planned rate or travel time.
- **Negative regression:** a catalog speed still wins in both seams.

## Enhancement pass summary

- CP-01 - Confirmed (Medium); line numbers updated to `machinery.ts:602-614, 952, 1731`.
- CP-02 - Confirmed (Low).
- CP-03 - Confirmed (Low), shared cold-wear constant.
- CP-04 - Confirmed (Low).
- CP-05 - Confirmed (Low), shared cold-exposure cap.
- NEW-01 - New (Low), dual 6/8 kph fallbacks.
- Counts: confirmed 5, corrected 0, invalidated 0, new 1.
- Shared-issue note: CP-03 and CP-05 have the same root cause as the beet and bulk-milk-tank
  cold findings; fix the shared constants once.

