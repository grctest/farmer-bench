# Findings and fixes — Row-crop tractor (300 hp)

No Critical findings. All locations source-verified. No runtime probe.

## RC300-01 — Cold-exposure loss has no annual exposure cap

- **Severity:** High
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`:2534-2593`); `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` (`:1525-1542`)
- **Prompt claims:** ≤8% per night for at most 6 exposures.
- **Source does:** 8% cap per night, decaying with an unbounded counter.
- **Why it matters:** a 160,000¢-class asset can lose unbounded condition/NAV over a freeze season.
- **Fix:** add `MACHINE_MAX_COLD_EXPOSURES_PER_YEAR = 6` and stop at the limit.
- **Positive regression:** 10 freezing nights yield exactly six losses.
- **Negative regression:** laid-up/warm cases unchanged.

## RC300-02 — Automatic Night lay-up spends without request or funds check

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`:2404-2407`, `:2457-2474`)
- **Prompt claims:** agent-chosen lay-up.
- **Source does:** hard-coded automatic lay-up of idle machines, 8,500¢ each, no cash guard.
- **Why it matters:** hidden spend; cash can go negative.
- **Fix:** gate on `layUpRequested` or an option; skip on insufficient cash with a notice.
- **Positive regression:** no request/no cash → no post.
- **Negative regression:** requested lay-up still posts once.

## RC300-03 — New-machine NAV exceeds the sale quote at mint

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery.ts:1147-1181`; `src/farmbench/engine/machinery.ts:565-580`; `src/farmbench/engine/scoring.ts:574-577`
- **Prompt/design claims:** one shared NAV/sale basis (`machinery.ts:556-564`).
- **Source does:** new units stamp `resaleValueCents = costCents`; sale applies 0.75 haircut.
- **Why it matters:** ~4,000,000¢ NAV overstatement on a new 300 hp unit until first wear.
- **Fix:** stamp new units through `realisticResaleValueCents`.
- **Positive regression:** NAV equals sale quote on purchase tick.
- **Negative regression:** ledger/purchase basis unchanged.

## RC300-04 — T3 acquisition needs certification and a lead that can exceed the horizon

- **Severity:** Medium
- **Location:** `src/farmbench/engine/equipment-acquisition.ts:38-50`; `src/farmbench/tools/registry/machinery.ts:842-854, 959-974`
- **Prompt claims:** the agent orders early and buys the T3 tractor.
- **Source does:** refuses without `equipment_training`; refuses an order whose 21-day lead crosses day 365.
- **Why it matters:** both are disclosed prerequisites, but the prompt omits them, and the usable window is days 1-344.
- **Fix:** document the certification step and the last order day in the prompt.
- **Positive regression:** certified agent ordering on day 300 receives the machine on day 321.
- **Negative regression:** an uncertified farm or a day-350 order is still refused.

## RC300-05 — Over-power implement pairing accepted without warning

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`:896-922`)
- **Prompt claims:** mismatched implements are refused/warned.
- **Source does:** only minimum power is enforced; a 75 hp implement binds silently.
- **Fix:** add an over-power diagnostic.
- **Positive regression:** 75 hp on 300 hp returns a diagnostic.
- **Negative regression:** under-power still refused.

## RC300-06 — Prompt cites private Night functions as exports

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery-system.ts:1166, 2323, 2404, 2614`
- **Fix:** export or update the prompt.
- **Positive regression:** symbol lookup resolves.
- **Negative regression:** Night pass calls each once.

## RC300-07 — Cold-season wear multiplier is 4, not 2

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts:181`; `src/farmbench/engine/machinery-system.ts:449-451`
- **Fix:** reconcile constant/documentation.
- **Positive regression:** a test pins the published value.
- **Negative regression:** warm 0.5 unchanged.

## RC300-08 — Contractor fallback does not cover transport/hauling

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:193`)
- **Prompt claims:** genuine fallback when out of service.
- **Source does:** hauling/trucking are recorded-only and move no grain.
- **Fix:** wire contractor hauling to transport settlement or narrow the claim.
- **Positive regression:** out-of-service tractor + hauling booking still moves grain.
- **Negative regression:** spray contracting still applies product and crop effect.
