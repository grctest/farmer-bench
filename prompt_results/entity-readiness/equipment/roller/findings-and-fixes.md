# Findings and fixes — Roller

## RL-01 — `crustingStandFactor` remains a deprecated alias (Low)

- **Location:** `src/farmbench/engine/timing-curves.ts:233-245`.
- **What the prompt claims:** ROLLER-R-02 (crustingStandFactor is a deprecated alias) remains open.
- **What source does:** the function still exists and wraps `crustingEmergenceLossFraction(rain, 'loam')`; the doc comment says new work must call the new curve directly.
- **Why it matters:** two names for the same physics invite drift; a caller can pass a different texture assumption than the live roll path.
- **Fix:** delete the alias or mark it `@deprecated` with a compile-time lint, and migrate any remaining caller to `crustingEmergenceLossFraction`.
- **Positive regression:** no remaining references to `crustingStandFactor`.
- **Negative regression:** existing callers that were migrated produce identical values.

Re-verified: `timing-curves.ts:233-245` (source-verified). A grep over `src` finds no caller other than the definition, so this is dead code rather than a live dual-name seam: deletion is safe and preferred over `@deprecated`.

## RL-02 (Low -> Medium) — Cold exposure is NOT exempt for the tankless roller; only cold start is

- **Location:** `src/farmbench/engine/machinery-system.ts:2555-2560` (original citation); corrected owners `:2570-2573`, `:378-383`; `src/farmbench/engine/machinery.ts:1509-1511`.
- **What the prompt claims:** cold start and exposure apply to the roller.
- **What source does:** machines without `fuelTankL` and `winterExposureEligible` are skipped.
- **Why it matters:** the prompt's cold-start assertions cannot be exercised on the roller.
- **Fix:** document the exemption or flag stored implements if exposure is intended.
- **Positive regression:** an eligible implement loses condition on a freeze.
- **Negative regression:** a tankless non-eligible implement is unchanged.

**Corrected:** the skip condition is `fuelTankL === undefined && winterExposureEligible !== true` (`machinery-system.ts:2555-2560`). Every machine created by the scenario or by `buy_machine` sets `winterExposureEligible: true` (`scenario.ts:600`; `registry/machinery.ts:1158`), so the roller is **not** skipped. Because it has no fuel tank, the exposure path then takes the sprayer water-freeze branch: `sprayerWaterFreezeRisk(true)` = 0.25 whenever it freezes (`machinery-system.ts:2570-2573`; `machinery.ts:1509-1511`), and the breakdown pass applies the same branch (`machinery-system.ts:378-383`). At 0 C that is up to ~1.6%/night condition loss (attenuated by exposure count) plus elevated breakdown risk for a dry steel roller that carries no water. Cold *start* is genuinely inapplicable (no fuel tank); cold *exposure* is not.

- **Regrade rationale (Low -> Medium):** the original finding was N-A and therefore hid a real, avoidable condition-loss and breakdown-risk charge on the roller every freezing night it is not laid up.
- **Fix assessment:** the original fix is wrong target ("document the exemption" - there is no exemption). Improved fix: scope the tankless water-freeze branch in `applyMachineColdExposure` and the breakdown cold-risk branch to spray-capable machines (catalog capability `spray` / kind `sprayer`, or a persisted "carries water" flag), or give dry implements a zero-water exposure path.
- **Regression:** positive - a dry roller parked over a freeze loses no condition from "water freeze" while a sprayer with boom residue still does; negative - a sprayer with `winterExposureEligible` still takes the 0.25 risk and a laid-up machine still takes zero.

## RL-03 — No hard six-night cold-exposure cap (Low)

- **Location:** `src/farmbench/engine/machinery-system.ts:2578-2586`.
- **What the prompt claims:** exposure capped at 6 nights/year.
- **What source does:** loss decays by `1/(1 + exposureCount*0.25)` with no hard night cap.
- **Why it matters:** a long freeze charges more than six nights at decaying amounts.
- **Fix:** add a `coldExposureCount >= 6` guard or correct the prompt.
- **Positive regression:** the seventh freezing night posts zero loss.
- **Negative regression:** the first six nights are unchanged.

Re-verified: `machinery-system.ts:2574-2582` (attenuation with a 10% floor), `coldExposureCount` persisted at `:2592` (source-verified). This is the same canonical issue as potato-planter PP4-04 and sprayer S60-04; it became materially relevant to the roller once RL-02 was corrected.

## RL-04 (Info) — ROLLER-R-01 appears resolved

- **Location:** `src/farmbench/tools/registry/machinery.ts:607-613` (`duplicateEquipmentAcquisition`).
- **What the prompt claims:** ROLLER-R-01 (second roller purchase allowed) remains open.
- **What source does:** the roller is not in `starting_fleet`, so the helper checks owned machines and returns true; a second buy/lease is refused with `DUPLICATE_EQUIPMENT`.
- **Why it matters:** the prompt's caveat is stale; recording it prevents a future audit re-reporting a closed item.
- **Fix:** none in code; update the prompt/audit note.
- **Positive regression:** second roller buy -> `DUPLICATE_EQUIPMENT`.
- **Negative regression:** first roller buy -> `OK`.

Re-verified: `duplicateEquipmentAcquisition` `machinery.ts:602-614`; `starting_fleet` `equipment.json:1001-1062` contains no `roller` (source-verified).

## NEW-01 — Automatic Night lay-up charges 8,500 c per machine without a request (Low)

- **Severity:** Low
- **Evidence class:** source-verified (no runtime probe)
- **File/symbol:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`automatic = true` at 2405; cash post at 2457-2474)
- **Why it matters:** in freezing season, with shed space, every idle machine is laid up and charged 8,500 c each even though the prompt describes lay-up as the agent's `lay_up_machine` decision. It is a small unrequested cash debit and it clears `layUpRequested` (`:2482`), so an explicit request can be consumed by the automatic branch.
- **Exact fix:** gate the automatic branch on `machine.layUpRequested` (the non-automatic branch already does) or disclose the automatic charge in the prompt.
- **Positive regression scenario:** no machine is laid up or charged until `lay_up_machine` is called.
- **Negative regression scenario:** an explicit call still posts exactly one 8,500 c line per machine.

## Enhancement pass summary

Dispositions (all source-verified; no runtime probe):

- RL-01: Confirmed - `timing-curves.ts:233-245`; no callers in `src`.
- RL-02: Corrected - Low -> Medium; cold exposure applies via the sprayer water-freeze branch (`machinery-system.ts:2555-2573`; `machinery.ts:1509-1511`), cold start does not.
- RL-03: Confirmed - `machinery-system.ts:2574-2582` (shared canonical issue).
- RL-04: Confirmed - `machinery.ts:602-614`; `equipment.json:1001-1062`.
- NEW-01: New - automatic lay-up charge (shared with potato-planter PP4-05).
- Invalidated: 0.
