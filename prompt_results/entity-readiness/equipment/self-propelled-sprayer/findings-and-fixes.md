# Findings and fixes — Self-propelled sprayer

No Critical findings. All locations source-verified. No runtime probe.

## SPS-01 — Cold-exposure loss has no annual exposure cap

- **Severity:** High
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`:2534-2593`); `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` (`:1525-1542`)
- **Prompt claims:** ≤8% per night for at most 6 exposures.
- **Source does:** 8% per-night cap with an unbounded decaying counter.
- **Why it matters:** unbounded condition/NAV loss on a 140,000¢ asset over a freeze season.
- **Fix:** add `MACHINE_MAX_COLD_EXPOSURES_PER_YEAR = 6` and stop at the limit.
- **Positive regression:** 10 freezing nights yield exactly six losses.
- **Negative regression:** laid-up/warm cases unchanged.

Re-verified: `machinery-system.ts:2534-2611` (`applyMachineColdExposure`) still has no annual cap - `coldExposureCount` only feeds a decay factor `Math.max(0.1, 1/(1+exposureCount*0.25))` (`:2579-2582`); `machinery.ts:1525-1542` caps the per-night loss at 8% only (`Math.min(8, ...)` at `:1539`). (source-verified)

Improved fix: `MACHINE_MAX_COLD_EXPOSURES_PER_YEAR = 6` belongs in `machinery.ts` beside `COLD_START_UPSET_PCT` (`:1491`) and must be read in `applyMachineColdExposure` before the loss is computed. The same fix is proposed by `utility-tractor-75`, `row-crop-tractor-300` and `row-crop-tractor-150`; it is one shared helper change, so apply it once in the Night pass rather than per entity report to avoid four conflicting edits.

## SPS-02 — Automatic Night lay-up spends without request or funds check

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`:2404-2407`, `:2457-2474`)
- **Prompt claims:** agent-chosen lay-up.
- **Source does:** hard-coded automatic lay-up, 8,500¢ per idle machine, no cash guard.
- **Why it matters:** hidden spend; cash can go negative.
- **Fix:** gate on `layUpRequested` or an option; skip on insufficient cash with a notice.
- **Positive regression:** no request/no cash → no post.
- **Negative regression:** requested lay-up still posts once and drains the boom when residue exists.

Re-verified: `machinery-system.ts:2404-2407` still hard-codes `const automatic = true;`, and the Night post at `:2457-2474` has no cash check (the tool path at `machinery-logistics.ts:1485` does). Current code adds gates the original did not name: lay-up only runs in the freezing season, needs a covered intact `machine_shed` with free floor space (`:2389-2402`, `:2427-2442`), and skips busy/out-of-service machines (`:2443-2449`). Scope is therefore narrower but the hidden-spend defect stands. (source-verified)

## SPS-03 — New-machine NAV exceeds the sale quote at mint

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery.ts:1147-1181`; `src/farmbench/engine/machinery.ts:565-580`; `src/farmbench/engine/scoring.ts:574-577`
- **Prompt/design claims:** one shared NAV/sale basis (`machinery.ts:556-564`).
- **Source does:** new units stamp `resaleValueCents = costCents`; the sale quote applies the 0.75 haircut.
- **Why it matters:** ~3,500,000¢ NAV overstatement on a new sprayer until first wear.
- **Fix:** stamp new units through `realisticResaleValueCents`.
- **Positive regression:** NAV equals sale quote on the purchase tick.
- **Negative regression:** ledger/purchase basis unchanged.

Re-verified: `tools/registry/machinery.ts:1163-1181` still stamps `resaleValueCents: used ? realisticResaleValueCents(...) : costCents`; `machinery.ts:565-580` applies `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (`:1765`) plus hours/age. At 0 hours/0 years the quote is exactly 0.75 × cost, so the 3,500,000¢ overstatement on a 14,000,000¢ sprayer is exact. (source-verified)

## SPS-04 — T3 acquisition needs certification and a lead that can exceed the horizon

- **Severity:** Medium
- **Location:** `src/farmbench/engine/equipment-acquisition.ts:38-50`; `src/farmbench/tools/registry/machinery.ts:842-854, 959-974`
- **Prompt claims:** the agent orders early against the 35-day lead.
- **Source does:** refuses without `equipment_training`; refuses an order whose 35-day lead crosses day 365.
- **Why it matters:** the usable order window is days 1-330; the prompt does not state this.
- **Fix:** document the certification step and the last order day.
- **Positive regression:** a certified agent ordering on day 320 receives the sprayer on day 355.
- **Negative regression:** an uncertified farm or a day-340 order is still refused.

Re-verified: `equipment-acquisition.ts:38-50` (`machineTierAllowedFor`) requires `equipment_training` for T2/T3; `tools/registry/machinery.ts:959-974` refuses when `dayOrdinal(day) + leadTimeDays > 365`. With the catalog lead of 35 (`equipment.json:192`) the last accepted order day is 330. (source-verified)

## SPS-05 — Prompt cites private Night functions as exports

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery-system.ts:1166, 2323, 2404, 2614`
- **Prompt claims:** exported symbols (including `applyCalibrationConsequences`).
- **Source does:** module-private functions called by `createMachinerySystem` (`:668-680`).
- **Fix:** export them or update the prompt.
- **Positive regression:** symbol lookup resolves.
- **Negative regression:** Night pass calls each once.

Re-verified: `applyCalibrationConsequences` (`:1166`), `applyMachineLayUp` (`:2404`), `applyMachineColdExposure` (`:2534`) and `runScheduledMaintenance` (`:2614`) are all `function` declarations without `export`, called from `createMachinerySystem` (`:668`, `:676`, `:680-681`). The old `:2323` cite is stale: that area now holds `MACHINE_LAY_UP_COST_CENTS` (`:2318`), and `applyMachineColdExposure` is the fourth private Night function the prompt cites. (source-verified)

## SPS-06 — `dieselQuoteCentsPerL` moved out of `fuel-pricing.ts`

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts:1329`
- **Prompt claims:** `fuel-pricing.ts#dieselQuoteCentsPerL`.
- **Source does:** the function lives in machinery; fuel-pricing owns constants/delivery.
- **Fix:** update the prompt reference.
- **Positive regression:** cited path resolves.
- **Negative regression:** all call sites keep the same quote.

Re-verified: `dieselQuoteCentsPerL` is exported from `engine/machinery.ts:1329`; its own doc comment (`:1322-1327`) states `fuel-pricing.ts` owns the constant `DIESEL_PRICE_CENTS_PER_L` and `fuelDeliveryCostCents`, not this function. Call sites: `machinery-logistics.ts:796`, `inputs.ts:975`, `observe.ts:249`, `scheduler/index.ts:1932`. (source-verified)

## SPS-07 — Cold-season wear multiplier is 4, not 2

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (`:181`); `src/farmbench/engine/machinery-system.ts:449-451`
- **Prompt claims:** cold `wearFactor` 2.
- **Source does:** freezing 4, warm 0.5.
- **Fix:** reconcile constant/documentation.
- **Positive regression:** a test pins the published value.
- **Negative regression:** warm 0.5 unchanged.

Re-verified: `COLD_WEAR_MULTIPLIER = 4` at `machinery.ts:181`, consumed as `(freezing ? COLD_WEAR_MULTIPLIER : 0.5) * (1 + fuelQualityUpliftPct(machine))` at `machinery-system.ts:449-451`. The prompt's "2" is stale documentation. (source-verified)

## Enhancement pass summary

| ID | Disposition | Evidence |
|----|-------------|----------|
| SPS-01 | Confirmed (High) | `machinery-system.ts:2534-2611`; `machinery.ts:1525-1542` |
| SPS-02 | Confirmed (Medium); scope narrower than stated | `machinery-system.ts:2404-2474` |
| SPS-03 | Confirmed (Medium) | `tools/registry/machinery.ts:1163-1181`; `machinery.ts:565-580` |
| SPS-04 | Confirmed (Medium) | `equipment-acquisition.ts:38-50`; `tools/registry/machinery.ts:959-974` |
| SPS-05 | Confirmed (Low); `:2323` stale | `machinery-system.ts:1166,2404,2534,2614` |
| SPS-06 | Confirmed (Low) | `machinery.ts:1329` |
| SPS-07 | Confirmed (Low) | `machinery.ts:181`; `machinery-system.ts:449-451` |

No new sprayer-specific defect was found that meets the evidence standard: the remaining cold-soak, lay-up, calibration-waste and sale paths all re-derived to the documented behaviour. Proposed fixes were checked for collisions: the SPS-01 fix is shared with `utility-tractor-75`, `row-crop-tractor-300` and `row-crop-tractor-150` and must be applied once in the shared Night helper; SPS-03's fix touches the shared mint stamp used by every machine purchase, so it needs the sale/NAV regression across all equipment; SPS-02's fix must keep the explicit `lay_up_machine` tool path (which already checks cash and returns `NO_COVERED_STORAGE`/`SHED_FAILED`) unchanged.
