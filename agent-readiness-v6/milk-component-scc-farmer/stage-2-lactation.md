# Stage 2 — Lactation

## Stage verdict

Partially functional. Daily yield, 3-strike/2-per-day milking frequency, missed sessions, dry-off economics and automatic dry-off at 305 days are live; the published `lactationCurveFraction` helper has no live caller (source-verified; runtime not re-probed).

## Scope

Trace daily milk, milking frequency, 305-day lactation, dry-off economics/timing, automatic dry cows and parlor/robotic prerequisites.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock action=dry_off` via `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` action table (:1477); daily accrual is Night-driven. | source-verified |
| Provider schema / fallback / aliases | `manage_livestock` fallback admits `action`, `herdId`, `head`, `unit`; no caller-controlled yield arguments. | source-verified |
| Dispatcher validation | `validateToolArgs` over closed fallback; dry-off rejects non-dairy and too-early herds. | source-verified |
| Handler | `dryOffLivestock` (:106-179): enforces dairy species, `<305` days in milk, ≥200-day economics, then sets `lactationDay=305`, `productUnits=0`, reduces mastitis and caps SCC at 300. | source-verified |
| Engine mutation | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` (:53-65) uses calibrated Wood curve at 2 or 3 milkings; `#missedMilkingFactor` (:68-73); `#dryOffEconomics` (:635-658); `#shouldDryOff` (:412-417); `src/farmbench/engine/livestock-tick.ts:962-1083` accrues nightly product units. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` and `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation:236-242` hold a dry cow's clock at 305. | source-verified |
| Persisted state / invariants | `lactationDay`, `milkingsPerDay`, `missedMilkings`, `productUnits`; invariants sweep non-negative safe integers. | source-verified |
| Observation | `get_herd_status.lactationDay/missedMilkings/milkingsPerDay`; `src/farmbench/engine/observe-alerts.ts:1040` raises a dry-off alert. | source-verified |
| Ledger / NAV / scoring | No direct dry-off posting; forgone milk reduces collectible inventory; herd value via `livestockNavValueCents`. | source-verified |

## Positive path

A 210-day-in-milk herd can be dried off economically; a missed session cuts the next day's yield by 15%; a 305-day herd is held dry automatically.

## Negative / guard path

Dry-off before 200 days → `VALIDATION_ERROR`; already-dry or non-dairy → `VALIDATION_ERROR`; unsupported milking frequency throws in `dailyMilkKg` rather than silently defaulting.

## Citations

`src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#missedMilkingFactor`, `#dryOffEconomics`, `#shouldDryOff`, `#lactationCurveFraction`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:106-179`; `src/farmbench/engine/livestock-tick.ts:962-1083`.

## Stage findings

- **MC-04 — Low:** `dairy-operations.ts#lactationCurveFraction` (:42-50) has no caller outside its definition; the live curve is `woodLactationYieldLbPerDay` via `dailyMilkKg`, so the documented helper is advisory drift.
