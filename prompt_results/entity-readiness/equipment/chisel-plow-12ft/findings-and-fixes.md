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

## CP-02 — Cold-start/cold-exposure stage is not applicable to a tankless implement (Low)

- **Location:** `src/farmbench/engine/machinery-system.ts:2555-2560` (`applyMachineColdExposure`); `:381` cold risk.
- **What the prompt claims:** cold start gives 0.25 failure and exposure loss applies to the plow.
- **What source does:** machines with no `fuelTankL` and no `winterExposureEligible` are skipped; the plow is tankless and not flagged.
- **Why it matters:** the prompt's cold-start assertions cannot be exercised on this entity; only the tractor is exposed.
- **Fix:** either document that implements are exempt (already partly done in `get_machinery_status`) or set `winterExposureEligible` for stored implements if exposure is intended.
- **Positive regression:** a plow with `winterExposureEligible` loses condition on a freezing night.
- **Negative regression:** a tankless, non-eligible plow is unchanged.

## CP-03 — Prompt drift: cold wear multiplier (Low)

- **Location:** `src/farmbench/engine/machinery.ts:181` (`COLD_WEAR_MULTIPLIER = 4`), used at `machinery-system.ts:449-450`.
- **What the prompt claims:** cold-season wearFactor 2 vs 0.5 mild.
- **What source does:** cold = 4 vs mild = 0.5.
- **Why it matters:** documentation/expectation drift for economic tuning.
- **Fix:** correct the prompt/spec text, or adjust the constant if 2 is intended.
- **Positive regression:** a freezing pass applies the documented multiplier.
- **Negative regression:** a mild pass still uses 0.5.

## CP-04 — No-till refusal omits the enabling tool (Low)

- **Location:** `src/farmbench/tools/registry-work-orders.ts:531-540`.
- **What the prompt claims:** `buildObservation` discloses the next enabling tool.
- **What source does:** `TILLAGE_SYSTEM_CONFLICT` returns `fieldId`, `tillageSystem`, `reason`, but no `enablingTool`.
- **Why it matters:** agent friction recovering from the refusal.
- **Fix:** add `enablingTool: 'set_tillage_system'` to the data payload.
- **Positive regression:** refusal payload contains the enabling tool.
- **Negative regression:** other refusal codes are unchanged.

## CP-05 — No hard six-night cold-exposure cap (Low)

- **Location:** `src/farmbench/engine/machinery-system.ts:2578-2586`.
- **What the prompt claims:** exposure loss capped at 6 nights/year.
- **What source does:** loss decays by `1/(1 + exposureCount*0.25)` with no hard night cap.
- **Why it matters:** a long freeze can charge more than six nights (at decaying amounts).
- **Fix:** add a `coldExposureCount >= 6` guard, or correct the prompt.
- **Positive regression:** the seventh freezing night posts zero loss.
- **Negative regression:** the first six nights are unchanged.
