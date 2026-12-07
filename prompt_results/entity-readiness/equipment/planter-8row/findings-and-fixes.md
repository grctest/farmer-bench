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
