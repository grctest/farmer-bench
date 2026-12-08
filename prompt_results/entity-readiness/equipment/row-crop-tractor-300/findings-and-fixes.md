# Findings and fixes — Row-crop tractor (300 hp)

No Critical findings. All locations source-verified. No runtime probe.

Enhancement pass (2026-12-08): every finding was re-derived from current source. Counts: 8 confirmed, 0 corrected, 0 invalidated, 0 new. Runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days if it is ever run).

## RC300-01 — Cold-exposure loss has no annual exposure cap

- **Severity:** High
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`:2534-2611`); `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` (`:1525-1542`)
- **Prompt claims:** ≤8% per night for at most 6 exposures.
- **Source does:** 8% cap per night, decaying with an unbounded counter.
- **Why it matters:** a 160,000¢-class asset can lose unbounded condition/NAV over a freeze season.
- **Fix:** add `MACHINE_MAX_COLD_EXPOSURES_PER_YEAR = 6` and stop at the limit.
- **Positive regression:** 10 freezing nights yield exactly six losses.
- **Negative regression:** laid-up/warm cases unchanged.

Re-verified: the counter and decay are `machinery-system.ts:2574-2592`; no annual limit exists under any name in `src/` (source-verified). The function now ends at `:2611`, not `:2593`. The fix is valid as written.

## RC300-02 — Automatic Night lay-up spends without request or funds check

- **Severity:** Medium
- **Location:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (`:2404-2407`, `:2457-2474`)
- **Prompt claims:** agent-chosen lay-up.
- **Source does:** hard-coded automatic lay-up of idle machines, 8,500¢ each, no cash guard.
- **Why it matters:** hidden spend; cash can go negative.
- **Fix:** gate on `layUpRequested` or an option; skip on insufficient cash with a notice.
- **Positive regression:** no request/no cash → no post.
- **Negative regression:** requested lay-up still posts once.

Re-verified: `const automatic = true;` (`:2405`) and the unchecked post (`:2457-2474`); `MACHINE_LAY_UP_COST_CENTS = 8_500` (`:2318`). `lending-night.ts:108` draws on the operating line when cash goes negative, so the hidden spend can pull credit too (source-verified). The fix is valid as written.

## RC300-03 — New-machine NAV exceeds the sale quote at mint

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery.ts:1147-1181`; `src/farmbench/engine/machinery.ts:565-580`; `src/farmbench/engine/scoring.ts:574-577`
- **Prompt/design claims:** one shared NAV/sale basis (`machinery.ts:556-564`).
- **Source does:** new units stamp `resaleValueCents = costCents`; sale applies 0.75 haircut.
- **Why it matters:** ~4,000,000¢ NAV overstatement on a new 300 hp unit until first wear.
- **Fix:** stamp new units through `realisticResaleValueCents`.
- **Positive regression:** NAV equals sale quote on purchase tick.
- **Negative regression:** ledger/purchase basis unchanged.

Re-verified: the new-unit stamp is still `costCents` (`tools/registry/machinery.ts:1163-1181`), NAV reads `resaleValueCents` (`scoring.ts:574-577`), and the quote goes through `realisticResaleValueCents` with the 0.25 haircut (`machinery.ts:565-580,1765,1773-1778`). 16,000,000 × 0.25 = 4,000,000¢ (source-verified). The fix is valid as written.

## RC300-04 — T3 acquisition needs certification and a lead that can exceed the horizon

- **Severity:** Medium
- **Location:** `src/farmbench/engine/equipment-acquisition.ts:38-50`; `src/farmbench/tools/registry/machinery.ts:842-854, 959-974`
- **Prompt claims:** the agent orders early and buys the T3 tractor.
- **Source does:** refuses without `equipment_training`; refuses an order whose 21-day lead crosses day 365.
- **Why it matters:** both are disclosed prerequisites, but the prompt omits them, and the usable window is days 1-344.
- **Fix:** document the certification step and the last order day in the prompt.
- **Positive regression:** certified agent ordering on day 300 receives the machine on day 321.
- **Negative regression:** an uncertified farm or a day-350 order is still refused.

Re-verified: `machineTierAllowedFor` (`equipment-acquisition.ts:38-50`) covers T2/T3; the horizon guard is `arrivalOrdinal > dayOrdinal(yearIndex, 365)` (`tools/registry/machinery.ts:959-974`), so day 344 + 21 = 365 is allowed and day 345 is refused (source-verified). Scope precision: the opening state (`scenario.ts:762-811`) ships no workers at all, and `operatorQualifiedTiers` is never seeded in `src/`. The fix is valid as written.

## RC300-05 — Over-power implement pairing accepted without warning

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts#checkMachineConfigure` (`:896-910`)
- **Prompt claims:** mismatched implements are refused/warned.
- **Source does:** only minimum power is enforced; a 75 hp implement binds silently.
- **Fix:** add an over-power diagnostic.
- **Positive regression:** 75 hp on 300 hp returns a diagnostic.
- **Negative regression:** under-power still refused.

Re-verified: `checkMachineConfigure` (`machinery.ts:832-961`); the only power branch is `powerHp === null || powerHp < requiredPowerHp` (`:896-910`). No over-power or tier check exists at pairing (source-verified). The fix is valid as written.

## RC300-06 — Prompt cites private Night functions as exports

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery-system.ts:1166, 2323, 2404, 2614`
- **Fix:** export or update the prompt.
- **Positive regression:** symbol lookup resolves.
- **Negative regression:** Night pass calls each once.

Re-verified: all four lines are still module-private functions (`applyCalibrationConsequences`, `applyMachineOdometer`, `applyMachineLayUp`, `runScheduledMaintenance`); `createMachinerySystem` (`:259`) and `MACHINE_LAY_UP_COST_CENTS` (`:2318`) are exported (source-verified). The fix is valid as written.

## RC300-07 — Cold-season wear multiplier is 4, not 2

- **Severity:** Low
- **Location:** `src/farmbench/engine/machinery.ts:181`; `src/farmbench/engine/machinery-system.ts:449-451`
- **Fix:** reconcile constant/documentation.
- **Positive regression:** a test pins the published value.
- **Negative regression:** warm 0.5 unchanged.

Re-verified: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`), consumed at `machinery-system.ts:449-451` (source-verified). The fix is valid as written.

## RC300-08 — Contractor fallback does not cover transport/hauling

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (`:193`)
- **Prompt claims:** genuine fallback when out of service.
- **Source does:** hauling/trucking are recorded-only and move no grain.
- **Fix:** wire contractor hauling to transport settlement or narrow the claim.
- **Positive regression:** out-of-service tractor + hauling booking still moves grain.
- **Negative regression:** spray contracting still applies product and crop effect.

Re-verified: `RECORDED_ONLY_CONTRACTOR_SERVICES` (`hire-contractor.ts:60-64`); the immediate haul path validates `lotId`/`bushels` (`:786-829`) but only echoes them (`:1166-1174`) and posts the expense (`:1085-1097`); `applyHaulWorkOrder` is never called. The description discloses recorded-only and names `haul_load` (`:199`) (source-verified).

**Improved fix:** settle contractor hauling through `applyHaulWorkOrder` (deterministic receipt id) or remove the misleading `hauledLotId`/`hauledBushels`/`dest` echo and return `NO_GRAIN_MOVED` with `enablingTool: 'haul_load'`. Regression: positive - both tractors out of service plus a hired haul still moves bushels and issues a receipt; negative - contractor spraying still applies product and crop effect.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| RC300-01 | Confirmed — no annual cap (`machinery-system.ts:2574-2592`) |
| RC300-02 | Confirmed — automatic unconditional 8,500¢ post |
| RC300-03 | Confirmed — 4,000,000¢ NAV overstatement at mint |
| RC300-04 | Confirmed — T3 certification + 21-day horizon guard |
| RC300-05 | Confirmed — minimum-power gate only |
| RC300-06 | Confirmed — four private Night functions |
| RC300-07 | Confirmed — cold multiplier 4 |
| RC300-08 | Confirmed — hauling/trucking recorded-only |

Counts: 8 confirmed / 0 corrected / 0 invalidated / 0 new. No runtime probe was performed.
