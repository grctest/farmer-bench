# Findings and fixes

Severity-ranked. All **source-verified**; none runtime-probed. Machine ids are state-derived (`M-*`).

Counts: **1 High, 1 Medium, 1 Low.**

## F09-01 (High) `repair_machine` prices from the pre-repair resale basis, so repairs near zero condition cost one cent while restoring large NAV

- Exact source: `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (1098-1108) → `#repairQuoteCents` (1078-1090) with `resaleValueAtCondition(machine, machine.condition)` (541-553, floor `max(1, ...)`); consumed by `#machineRepairQuote` (1180-1229) and posted by `src/farmbench/tools/registry/machinery-repair.ts:307-439`. Contrast: `src/farmbench/engine/shop.ts:325-328` prices the same gain from `fullConditionValueCents(machine)`.
- Caller chain: `repair_machine(machineId, conditionGain:100)` → `machineRepairQuote` → `dealerRepairQuoteCents` → `repairQuoteCents(resaleAtCondition, 100, false)` → at condition 0 the basis is 0 → quote = 1 cent → `postOnceKeyedLedgerEntry` repairs 1c / cash 1c → `repairMachine` writes condition 100 → `withRecomputedResale` restores resale to the full-condition basis (less hours/age/haircut).
- Persisted before/after: before `M-<n>.condition = 0`, `resaleValueCents ≈ 0`, machinery NAV near zero. After: `condition = 100`, `resaleValueCents = realisticResaleValueCents(...)`, machinery NAV up by the haircut-adjusted full value; cash down by 1 cent.
- Ledger effect: `repairs` debit 1 cent / `cash` credit 1 cent (plus inventory credit only for yard parts).
- Why it matters: the cost/gain ratio diverges as condition falls; the published `repairNetNavCents` reports a huge positive NAV gain for a one-cent charge. The shop path on the same machine charges the full-basis amount, so two repair authorities disagree by orders of magnitude.
- Exact fix: price the gain from the basis it restores. Either charge `repairQuoteCents(fullConditionValueCents(machine), conditionGainApplied, express)` (the already-computed `publishedQuoteCents` at `machinery-repair.ts:335`) or floor the current-basis quote at a published share of `repairValueGainCents(machine, conditionGainApplied)`; keep one authority for both the direct and the shop paths.
- Positive regression: a machine at condition 80 repaired 20 points charges the same regardless of prior history for the same gain and posts exactly once.
- Negative regression: a machine at condition 0 repaired to 100 must not cost 1 cent; the charged cents are at least the published share of the restored value, and `repairNetNavCents` is not a near-total windfall. Replaying the call returns `ALREADY_SETTLED`.

## F09-02 (Medium) Night scheduled maintenance restores condition to 100 for a flat routine-service fee

- Exact source: `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` (2707-2806): `repairMachine(machine, 100 - machine.condition, 0)` at 2793-2797, charged `machineMaintenanceCostCents(machine)` (2% of purchase/resale + 12,000 c, `machinery.ts:292-298`).
- Caller chain: Night machinery pass → `runScheduledMaintenance` → any machine with `maintenanceScheduled` or `machineServiceOverdue` and enough cash → full condition restore, `lastServiceEngineHours` reset, `odometerKm` reset.
- Persisted before/after: before `condition = 12`, hours H. After `condition = 100`, hours H (hours kept), cash − (0.02 × value + 12,000).
- Ledger effect: repairs debit / cash credit for the flat fee.
- Why it matters: the fee does not depend on the condition restored, so a heavily worn machine heals completely for the same price as a nearly-new one; this sidesteps the repair quote (F09-01) as the service authority and inflates machinery NAV and resale.
- Exact fix: restore at most the wear accrued since `lastServiceEngineHours` (or charge proportionally to the applied gain), and disclose the applied gain on the maintenance notice.
- Positive regression: servicing a machine that is 5 points worn restores 5 points and charges the published fee once.
- Negative regression: a machine at condition 12 serviced at Night does not jump to 100 for the flat fee; its applied gain is bounded and the NAV gain is matched by the charge.

## F09-03 (Low) Breakdown downtime is not persisted on `repairTimeDays`, so replacement-cover quotes understate it

- Exact source: `src/farmbench/engine/machinery-system.ts:500-517` stamps `readyTick` but no `repairTimeDays`; `src/farmbench/engine/shop.ts:499-536` reads `machine.repairTimeDays` for the replacement-cover quote and falls back to `1` day.
- Persisted before/after: `readyTick` = now + 2..5 days, `repairTimeDays` absent. The alert quotes cover for 1 day while the machine is actually down 2-5.
- Ledger effect: none directly; the misquoted cover fee under-prices the window (`quoteCustomHireReplacement` per-day fee).
- Exact fix: set `repairTimeDays` on the breakdown path from the same day count used for `readyTickAfterDays`.
- Positive regression: a repair booked through the tool reports the same `repairTimeDays` as its `readyTick` window.
- Negative regression: a Night breakdown's replacement-cover quote equals the quote for its real downtime, not one day.

## Resolved since prior audit

The previous run's report files in this folder were replaced without being carried forward as truth (batch rule). No prior finding is claimed resolved or still-open here; each finding was re-derived from current source. Symbol-level guards confirmed live in this pass: `repairLedgerOnceKey` (`ledger.ts:290`), `pausedWorkOrderIdsForMachine` (`machinery.ts:1239`), `completeReadyRepairs` (`machinery-system.ts:1071`), and `upkeepDeferredAccrualTickKey` (`finance-upkeep.ts:35`).
