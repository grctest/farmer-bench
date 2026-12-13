# Findings and fixes - Corn header (8-row)

1 High, 3 Medium, 4 Low. No Critical. Source-verified unless noted.

## GH-09 (High) - Header can be bound without an owned, delivered fleet record

- Where: `src/farmbench/tools/registry/machinery-configure.ts` 172-201; `src/farmbench/tools/registry-work-order-activation.ts` 1400-1455; `src/farmbench/engine/scheduler/machine-capability.ts` 199-236; `src/farmbench/engine/machinery-system.ts#workingHeaderMachineId` 240-257.
- Why: header resolution is catalog-only. The attachment branch requires a fleet record; the header branch does not. `corn_header_8row` can be mounted and used without purchase/lease and without the 7-day lead; it also accrues no wear.
- Fix: resolve the header against `state.machinery.machines` (machineId or equipmentId), require delivered and serviceable, and return `UNKNOWN_MACHINE` (enabling `buy_machine`), `MACHINE_NOT_DELIVERED`, `MACHINE_LAID_UP` or `MACHINE_OUT_OF_SERVICE` (enabling `repair_machine`/`unlay_machine`).
- Positive regression: owned, delivered header binds, stamps the combine, and wears.
- Negative regression: catalog-only header id is refused; no activation; cash and inventory unchanged.

## GH-01 (Medium) - Fixed setting windows; no corn-header-specific settings

- Where: `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` 1778-1784, `#combineRotorLossPct` 1799-1830; `src/farmbench/engine/harvest.ts#combineLossFromSettings` 355-413.
- Why: the windows are a frozen literal duplicated in two loss authorities with drifting thresholds; there is no snap-roll, head-height or gathering-chain setting for this header at all.
- Fix: persist a per-model window read by both functions, and add published header-specific settings priced in `combineLossFromSettings`.
- Positive regression: a wide-window combine at 21 mm concave is penalty-free; a low snap-roll reduces down-corn loss.
- Negative regression: out-of-window settings still pay the documented penalty.

## GH-03 (Medium) - Loss input is the day's weather, not a persisted stand condition

- Where: `src/farmbench/engine/crop-completion-harvest.ts` 817-838; `src/farmbench/engine/observe-alerts.ts` 1515-1545.
- Why: `lodgingPct` is independently recomputed at alert and settlement from the current day's wind/rain; no durable lodged state exists, so they can disagree and earlier lodging is forgotten.
- Fix: persist lodging on the stand and consume it in both paths.
- Positive regression: a stand lodged on day N is still priced/visible on day N+2.
- Negative regression: an upright stand in calm weather keeps base loss.

## GH-04 (Medium) - Opening NAV anchor exceeds the immediate sale quote

- Where: `src/farmbench/engine/scenario.ts` 590-628 (persisted 700,000c), `src/farmbench/engine/scoring.ts` 814, `src/farmbench/engine/machinery.ts#realisticResaleValueCents` 598-640, `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` 127-142.
- Why: opening machines bypass the condition write, so NAV carries 700,000c while a same-day sale pays `700000 * 0.75 = 525,000c`.
- Fix: stamp opening fleet through `withRecomputedResale` or publish the adjusted anchor.
- Positive regression: opening NAV equals opening sale quote.
- Negative regression: a maintained header still values above a worn one.

## GH-05 (Low) - `repairStructureToolEntries` is structure-only (prompt drift)

- Where: `src/farmbench/tools/registry/machinery-repair.ts` 646-657.
- Why: the prompt names it as the header repair path; it filters to `repair_structure`. Header repair is `repair_machine` in `repairToolEntries`.
- Fix: documentation. Positive regression: one `repair_structure`. Negative: no `repair_machine`.

## GH-06 (Low) - Header load does not change combine fuel burn

- Where: `src/farmbench/engine/machinery-system.ts` 400-420, 775-794; `src/farmbench/engine/machinery.ts#machineFuelBurnL` 1621-1649.
- Why: only the power unit burns its catalog rate; the 8-row header contributes no load term.
- Fix: bounded published header-load uplift keyed by the bound header row.
- Positive regression: a wider header raises L/h. Negative: no header leaves the base rate.

## GH-07 (Low) - A header acquires engine hours from wear

- Where: `src/farmbench/engine/machinery.ts#applyMachineWear` 320-322; `equipment.json` 1035 (`engine_hours: null`).
- Why: a null engine-hour value becomes worked hours, feeding service, auction hours depreciation and age.
- Fix: keep `engineHours` null for non-engine implements and track `workHours`.
- Positive regression: header work hours rise. Negative: engine hours stay null and no engine service is due.

## GH-08 (Low) - Prompt misstates `binEntryAllowed` as a lot-intake gate

- Where: `src/farmbench/engine/drying.ts#binEntryAllowed` 1865; `lat.md/machinery-labor.md` 27, 31.
- Why: it is a confined-space human-entry procedure; intake is bounded by `storageCapacityAvailable` and `UNSAFE_STORAGE`.
- Fix: documentation. Positive regression: a full bin refuses intake while entry safety can be true. Negative: a crusted bin refuses entry without by itself refusing intake.
