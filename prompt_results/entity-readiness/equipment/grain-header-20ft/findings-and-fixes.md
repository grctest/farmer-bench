# Findings and fixes - Grain header (20 ft)

1 High, 3 Medium, 4 Low. No Critical. All findings are source-verified unless noted.

## GH-03 (High) - Header can be bound without an owned, delivered fleet record

- Where: `src/farmbench/tools/registry/machinery-configure.ts` 172-201; `src/farmbench/tools/registry-work-order-activation.ts` 1400-1455; `src/farmbench/engine/scheduler/machine-capability.ts` 199-236; `src/farmbench/engine/machinery-system.ts#workingHeaderMachineId` 240-257.
- Why: header resolution uses the catalog only. Unlike the attachment branch, no fleet ownership/delivery/grounding check runs, so `grain_header_20ft` can be mounted and used without the 2,800,000c / 1,470,000c purchase or 63,000c/month lease, and the 7-day lead is skipped.
- Fix: resolve the header against `state.machinery.machines` first; refuse with `UNKNOWN_MACHINE` (enabling `buy_machine`), `MACHINE_NOT_DELIVERED`, `MACHINE_LAID_UP` or `MACHINE_OUT_OF_SERVICE` (enabling `repair_machine`/`unlay_machine`). Pass the fleet record into `machineCapabilityVerdict` so the grounded check is never skipped.
- Positive regression: an owned, delivered header binds, is stamped on the combine and receives wear.
- Negative regression: a catalog id with no fleet record is refused and no order is activated; cash and inventory are unchanged.

## GH-01 (Medium) - Combine setting windows are a module constant

- Where: `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` 1778-1784, read by `#combineRotorLossPct` 1799-1830 and by `src/farmbench/engine/harvest.ts#combineLossFromSettings` 355-413.
- Why: a machine model cannot publish its own band; the two loss authorities duplicate thresholds (7 vs 8 kph, 3 vs 4 mm) instead of one persisted window.
- Fix: persist the window on the combine/model row and read it in both functions; assert `COMBINE_SETTING_WINDOWS` equals the default.
- Positive regression: a wide-window combine at 21 mm concave is penalty-free.
- Negative regression: a narrow-window combine at 21 mm pays the documented rotor loss.

## GH-02 (Medium) - Header loss input is the day's weather, not a persisted stand condition

- Where: `src/farmbench/engine/crop-completion-harvest.ts` 817-838; `src/farmbench/engine/observe-alerts.ts` 1515-1545.
- Why: `lodgingPct` is recomputed from current wind/rain separately at alert and settlement; nothing durable is stored, so the two can disagree and a lodged-then-dried stand is priced as standing.
- Fix: persist lodging (or a bounded lodged state) on the stand and consume the same value in both paths.
- Positive regression: a stand lodged on day N is still priced/visible on day N+2.
- Negative regression: a standing stand in calm weather keeps base loss.

## GH-04 (Medium) - Opening NAV anchor exceeds the immediate sale quote

- Where: `src/farmbench/engine/scenario.ts` 590-628 (persisted 800,000c), `src/farmbench/engine/scoring.ts` 814 (NAV), `src/farmbench/engine/machinery.ts#realisticResaleValueCents` 598-640 and `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` 127-142 (sale quote).
- Why: opening machines bypass `withRecomputedResale`, so NAV carries 800,000c while `machineSaleQuoteCents` returns `800000 * 1 * 1 * 0.75 = 600,000c` (25% haircut). After any wear write, NAV applies the haircut too, making the opening figure transient.
- Fix: stamp opening-fleet machines through `withRecomputedResale` or publish the haircut-adjusted anchor.
- Positive regression: opening NAV equals the opening sale quote.
- Negative regression: a maintained header still values above a worn one.

## GH-05 (Low) - `repairStructureToolEntries` is structure-only (prompt drift)

- Where: `src/farmbench/tools/registry/machinery-repair.ts` 646-657.
- Why: the prompt names it as the header repair path; it filters to exactly `repair_structure`. Header repair lives in `repair_machine` from `repairToolEntries`.
- Fix: documentation - correct the prompt/tool map.
- Positive regression: the filtered list has one `repair_structure`. Negative: it has no `repair_machine`.

## GH-06 (Low) - Header load does not change combine fuel burn

- Where: `src/farmbench/engine/machinery-system.ts` 400-420, 775-794; `src/farmbench/engine/machinery.ts#machineFuelBurnL` 1621-1649.
- Why: the power unit burns its catalog rate; the header contributes no load term, so all headers burn the same.
- Fix: a bounded, published header-load uplift on the power unit rate keyed by the bound header row.
- Positive regression: a wider header raises L/h. Negative: no header leaves the base rate.

## GH-07 (Low) - A header acquires engine hours from wear

- Where: `src/farmbench/engine/machinery.ts#applyMachineWear` 320-322; opening `engine_hours: null` at `equipment.json` 1030.
- Why: `engineHours === null ? hours : engineHours + hours` gives a header a numeric engine-hour clock, feeding service, auction hours depreciation and age proxy.
- Fix: keep `engineHours` null for non-engine implements and track `workHours` separately.
- Positive regression: header work hours rise. Negative: header engine hours stay null and no engine service is due.

## GH-08 (Low) - Prompt misstates `binEntryAllowed` as a lot-intake gate

- Where: `src/farmbench/engine/drying.ts#binEntryAllowed` 1865; `lat.md/machinery-labor.md` 27, 31.
- Why: it is a confined-space human-entry procedure; intake is bounded by `storageCapacityAvailable` and `UNSAFE_STORAGE`.
- Fix: documentation - correct the prompt.
- Positive regression: a full bin refuses intake while entry safety can still be true. Negative: a crusted bin refuses entry without by itself refusing intake.
