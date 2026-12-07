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

## SPS-02 — Automatic Night lay-up spends without request or funds check

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`:2404-2407`, `:2457-2474`)
- **Prompt claims:** agent-chosen lay-up.
- **Source does:** hard-coded automatic lay-up, 8,500¢ per idle machine, no cash guard.
- **Why it matters:** hidden spend; cash can go negative.
- **Fix:** gate on `layUpRequested` or an option; skip on insufficient cash with a notice.
- **Positive regression:** no request/no cash → no post.
- **Negative regression:** requested lay-up still posts once and drains the boom when residue exists.

## SPS-03 — New-machine NAV exceeds the sale quote at mint

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery.ts:1147-1181`; `src/farmbench/engine/machinery.ts:565-580`; `src/farmbench/engine/scoring.ts:574-577`
- **Prompt/design claims:** one shared NAV/sale basis (`machinery.ts:556-564`).
- **Source does:** new units stamp `resaleValueCents = costCents`; the sale quote applies the 0.75 haircut.
- **Why it matters:** ~3,500,000¢ NAV overstatement on a new sprayer until first wear.
- **Fix:** stamp new units through `realisticResaleValueCents`.
- **Positive regression:** NAV equals sale quote on the purchase tick.
- **Negative regression:** ledger/purchase basis unchanged.

## SPS-04 — T3 acquisition needs certification and a lead that can exceed the horizon

- **Severity:** Medium
- **Location:** `src/farmbench/engine/equipment-acquisition.ts:38-50`; `src/farmbench/tools/registry/machinery.ts:842-854, 959-974`
- **Prompt claims:** the agent orders early against the 35-day lead.
- **Source does:** refuses without `equipment_training`; refuses an order whose 35-day lead crosses day 365.
- **Why it matters:** the usable order window is days 1-330; the prompt does not state this.
- **Fix:** document the certification step and the last order day.
- **Positive regression:** a certified agent ordering on day 320 receives the sprayer on day 355.
- **Negative regression:** an uncertified farm or a day-340 order is still refused.

## SPS-05 — Prompt cites private Night functions as exports

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery-system.ts:1166, 2323, 2404, 2614`
- **Prompt claims:** exported symbols (including `applyCalibrationConsequences`).
- **Source does:** module-private functions called by `createMachinerySystem` (`:668-680`).
- **Fix:** export them or update the prompt.
- **Positive regression:** symbol lookup resolves.
- **Negative regression:** Night pass calls each once.

## SPS-06 — `dieselQuoteCentsPerL` moved out of `fuel-pricing.ts`

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts:1329`
- **Prompt claims:** `fuel-pricing.ts#dieselQuoteCentsPerL`.
- **Source does:** the function lives in machinery; fuel-pricing owns constants/delivery.
- **Fix:** update the prompt reference.
- **Positive regression:** cited path resolves.
- **Negative regression:** all call sites keep the same quote.

## SPS-07 — Cold-season wear multiplier is 4, not 2

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (`:181`); `src/farmbench/engine/machinery-system.ts:449-451`
- **Prompt claims:** cold `wearFactor` 2.
- **Source does:** freezing 4, warm 0.5.
- **Fix:** reconcile constant/documentation.
- **Positive regression:** a test pins the published value.
- **Negative regression:** warm 0.5 unchanged.
