# Findings and fixes — equipment winter-lay-up farmer

Severity order: Critical / High / Medium / Low. All claims source-verified; no runtime probe was run for this lens.

## F-01 — High — Profit lens is a 1-day condition proxy that never lays up a machine

**Evidence:** `lifecycle-drivers-environmental.ts#machineLens` (`:457-471`) backs id `equipment-winter-lay-up-farmer` (`:947-953`) with `SOUND`/`WORN` patches; no `lay_up_machine` step. `scenario-library.ts#runLensCounterfactual` (`:788`) uses `days = 1`; `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** add a 365-day `winter_lay_up` driver storing careful vs exposed fleets and comparing condition, resale, 8,500-cent costs and NAV.

## F-02 — Medium — Cited `applyMachineLayUp` is private; the public tool duplicates it

**Evidence:** `machinery-system.ts#applyMachineLayUp` (`:1541`) is module-private and used only by the Night pass. The public `lay_up_machine` handler (`tools/registry/machinery-logistics.ts:1215-1289`) independently posts the same cost and stamps the same seams, with a comment at `:1249-1251` explaining non-duplication. Two authorities for one mechanic can drift.
**Fix:** export `applyMachineLayUp` (or a shared `layUpMachine(state, machineId, clock, catalog)`) and have the tool and Night pass both call it.

## F-03 — Medium — Tool accepts but ignores `daysUntilFreeze` and `fuelLitres`

**Evidence:** `layUpToolEntry.inputSchema` (`machinery-logistics.ts:1123-1135`) declares both; the handler (`:1136-1214`) reads only `machineId`/`structureId`/`dry_run`. `daysUntilFreezingSeason` is used only in the dry-run result (`:1223`).
**Fix:** implement both arguments or remove them from the schema and fallback keys.

## F-04 — Medium — Cold-exposure loss saturates after six nights

**Evidence:** `machinery-system.ts:1687-1692` sets `loss = 0` when `exposureCount >= 6`; further freezing nights are free. Only fuel-regime or `winterExposureEligible` machines are exposed (`:1669-1675`).
**Fix:** use a diminishing positive loss and publish `coldExposureCount`/`remainingExposureNights`; extend eligibility to idle implements.

## F-05 — Low — Lay-up can be applied to a busy machine

**Evidence:** the tool handler (`machinery-logistics.ts:1145-1214`) has no active/reserved work-order guard, while the Night helper does (`machinery-system.ts:1557-1562`).
**Fix:** mirror the busy-order check and return `MACHINE_BUSY` with the order id.

## What is confirmed working (not findings)

- `lay_up_machine` registered phase `M/A/E` with hand-written and fallback schemas (`machinery-logistics.ts:1114-1135`; `input-schema-fallbacks.json:tools.lay_up_machine`).
- Real 8,500-cent balanced posting, `laidUp`/through-year stamp, sprayer drained seam and `MACHINE_LAID_UP` notice (`machinery-logistics.ts:1228-1288`; `machinery-system.ts:1455,1458`).
- Protection is enforced by `layUpProtectionActive`/`layUpCoverActive` and spares both cold-soak (`machinery-system.ts:1488-1518,1676`) and machine storm damage (`infrastructure-assets.ts:894`).
- Opening shed has 3,000 sq ft at 200 sq ft/implement (`scenario.ts:93-99`; `infrastructure-assets.ts:121`); observation publishes laid-up state and the exposure alert points to `lay_up_machine` (`observe.ts:1942-1954`; `observe-alerts.ts:2227`).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
