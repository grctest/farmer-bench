# Findings and fixes

Ranked by severity. All `source-verified`; no runtime probe.

## F-H1 (High) — Low-condition repair compounds NAV because the cash quote scales with condition while the uplift does not

- **Severity:** High
- **Evidence class:** source-verified (arithmetic)
- **File/symbol:** `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (`:1045-1055`), `#repairValueGainCents` (`:1066-1079`); `src/farmbench/tools/registry/machinery-repair.ts` quote/charge (`:267-282`).
- **Why:** The cash charge is `full·c/100 · g/100` (current resale basis), but NAV rises by `A·full·g/100` where `A` is the appraisal haircut. Net per repair is `full·g/100·(A − c/100)`, positive whenever `c < 100·A`; the yard vendor charges half. An agent can repeatedly repair a worn machine to bank NAV above cost.
- **Exact fix:** Price the charge from the same basis as the uplift, e.g. `repairQuoteCents(fullConditionValueCents(machine), gain, express)` for every vendor (as `shop.openRepairJob` already does), or charge `repairValueGainCents(machine, gain)` directly. Keep the current-basis figure only as an audit field.
- **Positive regression scenario:** For a machine at condition 20 with haircut `A`, one repair must have `cost >= valueGain` (net NAV <= 0), and repeating must not increase NAV.
- **Negative regression scenario:** A healthy machine near 100 must still be repairable at the published quote, and a leased machine (NAV zero) must never mint NAV.

## F-M1 (Medium) — `repair_machine` books the condition/NAV uplift at job open, before the repair window

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/machinery-repair.ts:303-319`; `src/farmbench/engine/machinery.ts#repairMachine` (`:448-457`).
- **Why:** `repairMachine` writes the new condition immediately while `outOfService: true` and `readyTick` is in the future. Parts may still be "ordered". NAV reflects a completed repair that is not complete.
- **Exact fix:** Record the pending job (condition gain, parts status, ready tick) and apply `repairMachine` at the ready tick in a Night pass (mirror `completeRepairJob`), or gate the NAV write on `readyTick`.
- **Positive regression scenario:** Opening a repair with parts ordered must leave machinery NAV unchanged until the ready tick, then move it once.
- **Negative regression scenario:** A same-day, in-stock repair must still complete without an extra Night.

## F-M2 (Medium) — `assetDebtHaircutPct` is never applied, so deferred upkeep has no valuation cost

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct` (`:265-269`).
- **Why:** The helper models a bounded 0.1%/point (max 30%) haircut, but it has no caller outside the public barrels; deferred debt only feeds breakdown probability through `neglectUpliftPct`. The documented bounded cost is not realised.
- **Exact fix:** Apply `assetDebtHaircutPct` to the affected asset bucket in `scoring.ts` (or to `resaleValueCents` at the upkeep read), from the same accumulated `debtPoints` used by `upkeepDebtLevels`.
- **Positive regression scenario:** An asset with deferred debt must show a lower NAV than the same asset without it, bounded at 30%.
- **Negative regression scenario:** No deferred debt must leave NAV byte-identical.

## F-L1 (Low) — `dueWindowOpen` has no live caller; the due window does not gate preventive work

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/upkeep.ts#dueWindowOpen` (`:149-152`); `src/farmbench/tools/registry/finance.ts:748-751`.
- **Why:** The predicate is only re-exported, and `defer_upkeep` accepts caller-chosen due days for a new item, so an agent can open/claim work outside the window.
- **Exact fix:** In the upkeep-claim handler (and `defer_upkeep` for existing items), refuse unless `dueWindowOpen(item, state.clock.day)` and return `DUE_WINDOW_CLOSED` with the window; derive due days from the ledger rather than caller input.
- **Positive regression scenario:** Claiming an item outside its window must be rejected with its window echoed.
- **Negative regression scenario:** Claiming inside the window must succeed.

## F-L2 (Low) — Duplicate open repair jobs allowed for one machine

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#openRepairJob` (`:289-404`).
- **Why:** The handler caps total open jobs but does not reject a second open job for the same machine, so parts can be consumed and quotes paid twice for one repair.
- **Exact fix:** Return `PRECONDITION_FAILED` when `shop.jobs.some(j => !j.complete && j.machineId === machineId)`.
- **Positive regression scenario:** A second open on the same machine must be refused with the existing job id.
- **Negative regression scenario:** Two different machines must each open normally.
