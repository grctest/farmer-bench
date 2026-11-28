# Findings and fixes — equipment winter-lay-up farmer (re-run)

Severity order: Critical / High / Medium / Low. All findings re-verified this pass.

## F-01 — High — Profit lens is a 1-day condition proxy that never lays up a machine

**Evidence (source-verified):** `machineLens` (`lifecycle-drivers-environmental.ts:457-471`) backs id `equipment-winter-lay-up-farmer` (`:947-953`) with `SOUND`/`WORN` patches; no lay-up step. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`); `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** add a 365-day `winter_lay_up` driver storing careful vs exposed fleets and comparing condition, resale, 8,500-cent costs and NAV.

## F-02 — Medium — Cited `applyMachineLayUp` is private; the public tool duplicates it

**Evidence (source-verified):** `machinery-system.ts#applyMachineLayUp` (`:1582`) is a module-private `function`, used only by the Night pass. The public `lay_up_machine` handler (`machinery-logistics.ts:1114-1293`) independently posts the same cost and stamps the same seams, with a comment at `:1249-1251` explaining non-duplication. Two authorities for one mechanic can drift.
**Fix:** export `applyMachineLayUp` (or a shared `layUpMachine(state, machineId, clock, catalog)`) and have both the tool and Night pass call it.

## F-03 — Medium — Tool accepts but ignores `daysUntilFreeze` and `fuelLitres`

**Evidence (source-verified):** `layUpToolEntry.inputSchema` (`:1123-1135`) declares both; the handler (`:1136-1293`) reads only `machineId`/`structureId`/`dry_run`. `daysUntilFreeze` appears only in the dry-run preview (`:1223`); `fuelLitres` is never read.
**Fix:** implement both arguments or remove them from the schema and fallback keys.

## F-04 — Medium — Cold-exposure loss saturates after six nights

**Evidence (source-verified):** `machinery-system.ts:1733` sets `loss = 0` when `exposureCount >= 6`; further freezing nights are free. Only fuel-regime or `winterExposureEligible` machines are exposed (`:1713`).
**Fix:** use a diminishing positive loss and publish `coldExposureCount`/`remainingExposureNights`; extend eligibility to idle implements.

## F-05 — Low — Lay-up can be applied to a busy machine

**Evidence (source-verified):** the tool handler (`:1136-1214`) checks `ALREADY_LAID_UP`, covered shed, catalog and funds but has no active/reserved work-order guard, while the Night helper does (`machinery-system.ts:1585-1589`).
**Fix:** mirror the busy-order check and return `MACHINE_BUSY` with the order id.

## Confirmed working (not findings)

- `lay_up_machine` registered phase `M/A/E` with hand-written and fallback schemas (source-verified).
- Real 8,500-cent balanced posting, through-year stamp, sprayer drained seam and notice (source-verified).
- Protection enforced by `layUpProtectionActive`/`layUpCoverActive` (`:1488-1518`), spares cold-soak and storm damage (source-verified).
- Covered shed capacity and observation/enabling alert present (source-verified).

## Previously-reported items that no longer reproduce

None; all five prior findings still reproduce.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
