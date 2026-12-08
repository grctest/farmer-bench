# Findings and fixes - Planter (8-row)

Severity-ranked; all locations from the current tree.

## P8-01 - Starting-fleet planter is calibration-overdue on day 0

- **Severity:** Medium
- **Location:** `src/farmbench/engine/scenario.ts` (lines 590-618); `src/farmbench/engine/calibration.ts#calibrationOverdue` (lines 304-332)
- **What the prompt claims:** A freshly available planter plants the correct population; the overdue penalty applies only after 365 days.
- **What the source does:** Starting-fleet machines are built without `calibrationDays`. `calibrationOverdue` treats a missing stamp as never calibrated, so `planterSeedErrorPct` (12%) and the emergence penalty apply to the first plant until the agent calibrates.
- **Why it matters:** The opening planter silently plants a thin, uneven stand, which is materially misleading and costs yield.
- **Exact fix:** Stamp `calibrationDays` for starting-fleet machines in `scenario.ts` (e.g. `{ planter: 1 }` for plant-capable units), or have `calibrationOverdue` treat a machine acquired this season as current.
- **Positive regression:** A season-start `plant` order uses 0% seed error.
- **Negative regression:** After 365 days without calibration, the same order uses 12% error.

## P8-02 - `clean_implement` is unregistered and the fouling seam is unconsumed

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery-logistics.ts` (lines 336-389 helpers, line 395 `cleanImplementToolEntry`); `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
- **What the prompt/source claims:** The helpers' doc comments say fouling is read by wear/fuel/emergence settlement and cleared by a paid cleanout.
- **What the source does:** `cleanImplementToolEntry` is not included in `machineryToolEntries`, so `clean_implement` is not exposed. `implementFoulingPct`, `implementCleaningGate`, `foulingFuelUpliftPct` and `foulingWearUpliftPct` have no caller outside their own module.
- **Why it matters:** A documented mechanic (planter residue) is dead: neither the tool nor the consequence exists, so the agent cannot act on it and it never bites.
- **Exact fix:** Register `cleanImplementToolEntry` in `machineryToolEntries`, and consume `implementCleaningGate`/`foulingWearUpliftPct` in planting settlement (`crop-completion.ts`) or delete the seam and its doc claims.
- **Positive regression:** A fouled planter is refused at completion until `clean_implement` clears it.
- **Negative regression:** A cleaned planter plants normally and pays 2,500 c once.

## P8-03 - `no_till_coulter` grants no no-till behaviour

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (lines 1126-1133); `src/farmbench/engine/crop-completion.ts` (line 951)
- **What the prompt claims:** `no_till_coulter` (250 kg, 45,000 c) is a real factory option that changes field state.
- **What the source does:** It contributes only 250 kg weight and a price. Completion reads only `precision_seed_meter`; the coulter does not enable no-till, relieve compaction or change residue.
- **Why it matters:** The agent pays 45,000 c for an option whose only effect is extra compaction and fuel, the opposite of its name.
- **Exact fix:** In `crop-completion.ts`, read `installedOptions.includes('no_till_coulter')` and reduce compaction uplift / allow planting into residue; or rename the option to reflect a ballast-only effect.
- **Positive regression:** With the coulter fitted, planting into high-residue ground incurs less compaction.
- **Negative regression:** Without it, the same field incurs the full compaction uplift.

## P8-04 - Cold-season wear multiplier is 4, not 2 vs 0.5

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (line 181)
- **What the prompt claims:** Cold-season wearFactor 2 against 0.5 in mild conditions.
- **What the source does:** The exported cold multiplier is 4.
- **Why it matters:** Documentation drift; the agent's wear model is wrong in prose.
- **Exact fix:** Update the prompt/lat.md, or adjust the constant if 4 is unintended.
- **Positive regression:** n/a.
- **Negative regression:** n/a.

## P8-05 - Cold exposure has no 6-night annual cap (shared)

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (lines 2534-2605)
- **What the prompt claims:** Exposure loss is capped at 8%/night and 6 nights/year.
- **What the source does:** The 8% per-night cap exists; the six-night ceiling does not, and loss continues with diminishing returns.
- **Why it matters:** An unstored planter can lose more than the documented ceiling.
- **Exact fix:** Stop applying loss when `coldExposureCount >= 6` for the year.
- **Positive regression:** The 7th cold night changes nothing.
- **Negative regression:** Nights 1-6 each lose at most 8%.

## New findings (enhancement pass)

### NEW-01 (Medium) - The `calibration_kit` factory option is a no-op

- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/machinery.ts:1223-1233` (purchase stamp: `kitCalibrationDays(...) ?? deliveredCalibrationDays(...)`), `:323-347` (`kitCalibrationDays` and `deliveredCalibrationDays`), `src/farmbench/engine/machinery.ts:1160-1165` (`calibration_kit`, 35,000¢, 30 kg).
- **What the prompt claims:** the dealer calibration kit calibrates the machine at purchase.
- **What the source does:** `kitCalibrationDays` returns `deliveredCalibrationDays(capabilities, ordinal)`, and the fallback calls the identical function with the identical arguments. A planter is stamped `planter` whether or not the kit is bought, so the option buys only 30 kg of extra compaction weight for 35,000¢. On the lease path no calibration is stamped at all, so the kit is inert there too. The existing test (`tests/unit/entity-readiness/contractors-equipment-dealer.test.ts:631-655`) asserts the stamp exists, not that the kit changes it.
- **Why it matters:** a priced factory option advertises a benefit that is already free, which is materially misleading when the buy tool description lists it among real options.
- **Exact fix:** make the kit the authoritative source of the purchase stamp (drop the unconditional fallback), or give it a distinct effect (e.g. stamp `tyres` as well, or extend the interval) and document it. Check every consumer of `deliveredCalibrationDays` first: the same helper stamps sprayers and combines, so removing the fallback changes their day-0 state too.
- **Positive regression:** buying a planter without the kit leaves `calibrationDays.planter` absent (or overdue after 365 days); buying with the kit stamps it.
- **Negative regression:** the kit never stamps a kind the machine cannot use; price and weight are still posted exactly once.

### NEW-02 (Medium) - `TYRES_UNCALIBRATED` is emitted for the planter but cannot be cleared

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/machinery-system.ts:1401-1411` (unconditional tyre branch), `src/farmbench/tools/registry/machinery-logistics.ts:86-105` (`calibrationKindsForMachine`; planter maps to `['planter']` only), `:149-163` (`CALIBRATION_NOT_APPLICABLE`), `src/farmbench/tools/registry/machinery.ts:1223-1233` (purchase stamps `planter`).
- **What the prompt claims:** a bad setting is disclosed and the enabling tool fixes it.
- **What the source does:** for every operating order, `applyCalibrationConsequences` checks `overdue('tyres')` regardless of the machine's applicable kinds. A bought planter has `calibrationDays = { planter }`, so the tyres check is overdue and a `TYRES_UNCALIBRATED` notice is added on every plant pass. `calibrate_equipment {kind:'tyres'}` is then refused with `CALIBRATION_NOT_APPLICABLE` because the planter's mapping omits `tyres`.
- **Why it matters:** a permanent false alert that the agent cannot act on, which also trains the agent to ignore a code that is real on tractors.
- **Exact fix:** gate the tyre branch on the machine's actual calibration mapping (`calibrationKindsForMachine(...).includes('tyres')`), or add `tyres` to the planter mapping if that routine is intended. Resolve the mapping once and share it between the calibrate tool and `applyCalibrationConsequences`. Shared with `planter-16row` and `potato-harvester-2row` (same root cause); fix once centrally.
- **Positive regression:** after calibrating the planter, no `TYRES_UNCALIBRATED` notice is emitted for it.
- **Negative regression:** a tractor (tyres mapped) still gets the notice when overdue and stops getting it after `calibrate_equipment {kind:'tyres'}`.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
|---|---|---|---|
| P8-01 | Medium | Confirmed | Medium |
| P8-02 | Medium | Confirmed | Medium |
| P8-03 | Medium | Confirmed | Medium |
| P8-04 | Low | Confirmed | Low |
| P8-05 | Low | Confirmed | Low |
| NEW-01 | - | New (`calibration_kit` no-op) | Medium |
| NEW-02 | - | New (unclearable tyre notice; shared) | Medium |

Counts: confirmed 5, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 2.
No runtime probe was performed; every disposition above is source-verified.
