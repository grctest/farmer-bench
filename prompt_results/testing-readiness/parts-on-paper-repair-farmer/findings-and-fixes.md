# Findings and fixes

Ranked by severity. All `source-verified`; no runtime probe.

## F-H1 (High) — Low-condition repair compounds NAV because the charge scales with condition but the uplift does not

- **Severity:** High
- **Evidence class:** source-verified (arithmetic)
- **File/symbol:** `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (`:1098-1108`), `#repairValueGainCents` (`:1119-1132`), `#machineRepairQuote` (`:1180-1229`); `src/farmbench/tools/registry/machinery-repair.ts` quote and charge (`:307-318`).
- **Why:** the cash charge is `full·condition/100 · gain/100` (current resale basis), but NAV rises by `H·full·gain/100` where `H` is the hours/age/used appraisal factor. Net per repair is `full·gain/100·(H − condition/100)`, positive whenever `condition < 100·H`; the yard vendor charges half the labour leg. An agent can repeatedly repair a worn machine to bank NAV above cost. `lat.md/machinery-labor.md#Machinery wear` claims quotes scale from the full-condition basis so this cannot happen; the shop path does, the direct repair path does not.
- **Exact fix:** price the charge from the same basis as the uplift for every vendor, e.g. `repairQuoteCents(fullConditionValueCents(machine), gain, express)` (as `shop.openRepairJob` does), or charge `repairValueGainCents(machine, gain)` directly. Keep the current-basis figure as an audit field only.
- **Positive regression scenario:** for a machine at condition 20 with appraisal factor `H`, one repair must have `cost >= valueGain` (net NAV <= 0), and repeating must not increase NAV.
- **Negative regression scenario:** a healthy machine near 100 must still be repairable at the published quote, and a leased machine (NAV zero) must never mint NAV.

## F-M1 (Medium) — `repair_machine` books the condition/NAV uplift at job open, before the repair window

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/machinery-repair.ts:367-386`; `src/farmbench/engine/machinery.ts#repairMachine` (`:501-510`).
- **Why:** `repairMachine` writes the new condition immediately while `outOfService: true` and `readyTick` is in the future, and `partsStatus` may be `ordered`/`express`. NAV reflects a completed repair that is not complete.
- **Exact fix:** record the pending job (condition gain, parts status, ready tick) and apply `repairMachine` at the ready tick in a Night pass (mirror `completeRepairJob`), or gate the NAV write on `readyTick`.
- **Positive regression scenario:** opening a repair with parts ordered must leave machinery NAV unchanged until the ready tick, then move it once.
- **Negative regression scenario:** a same-day, in-stock repair must still complete without an extra Night.

## F-M2 (Medium) — `assetDebtHaircutPct` is never applied, so deferred upkeep has no valuation cost

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct` (`:262-269`).
- **Why:** the helper models a bounded 0.1%/point (max 30%) haircut, but it has no caller outside the public barrels (`src/farmbench/public/engine.ts:302`, `src/farmbench/public/engine-finance.ts:253`). Deferred debt only raises breakdown probability through `neglectUpliftPct` and accrues cash; the documented bounded asset cost is not realised.
- **Exact fix:** apply `assetDebtHaircutPct` to the affected asset bucket in `scoring.ts` (or at the upkeep read that writes `resaleValueCents`) from the same accumulated `debtPoints` used by the debt-level readout.
- **Positive regression scenario:** an asset with deferred debt must show lower NAV than the same asset without it, bounded at 30%.
- **Negative regression scenario:** no deferred debt must leave NAV byte-identical.

## F-L1 (Low) — `dueWindowOpen` has no live caller; the due window does not gate preventive work

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/upkeep.ts#dueWindowOpen` (`:149-152`); `src/farmbench/tools/registry/labor.ts#choreTargetError` (`:119-151`), `#applyChoreEffect` (`:159-215`).
- **Why:** the predicate is only re-exported. The live upkeep claim is the chore path, which accepts any known upkeep id without a window check, and `defer_upkeep` accepts caller-chosen due days for a new item.
- **Exact fix:** gate `choreTargetError` for upkeep ids on `dueWindowOpen(item, state.clock.day)`, returning `DUE_WINDOW_CLOSED` with the window; derive new-item due days from the ledger rather than caller input. Do not block `defer_upkeep` for existing items: deferral is how overdue debt is recorded.
- **Positive regression scenario:** claiming an item outside its window must be rejected with its window echoed.
- **Negative regression scenario:** claiming inside the window must succeed.

## F-L2 (Low) — Duplicate open shop repair jobs allowed for one machine

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#openRepairJob` (`:289-404`).
- **Why:** the handler caps total open jobs (`:302-304`) but does not reject a second open job for the same machine, so parts can be consumed and quotes paid twice for one repair. `repair_machine` refuses a pending repair (`REPAIR_ALREADY_PENDING`, `src/farmbench/tools/registry/machinery-repair.ts:127-136`), but the shop path has no such guard.
- **Exact fix:** return `PRECONDITION_FAILED` when `shop.jobs.some((job) => !job.complete && job.machineId === machineId)` or the machine is already `outOfService`.
- **Positive regression scenario:** a second open on the same machine must be refused with the existing job id.
- **Negative regression scenario:** two different machines must each open normally.

## F-L3 (Low) — `openRepairJob` consumes a part and a bay slot at full condition

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#openRepairJob` (`:315-334`, `:365`).
- **Why:** `appliedGain = Math.min(20, Math.max(0, 100 - machine.condition))` is zero at condition 100, so `quoteCents` is zero, yet the handler still requires one on-hand part, decrements it, and opens a job with `conditionGain: 0` that occupies bay hours and a job slot. The agent loses a part for no repair.
- **Exact fix:** after computing `appliedGain` (`:315`) and before the part is consumed (`:332-334`), return `PRECONDITION_FAILED` when `appliedGain <= 0`.
- **Positive regression scenario:** opening a repair at condition 100 is refused and leaves parts, jobs, bay hours and cash unchanged.
- **Negative regression scenario:** a machine at condition 99 still opens, consumes exactly one part, and completes normally.

## F-L4 (Low) — `partsStatus: 'ordered'` is unreachable in `openRepairJob`

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts:312-316`, `:365`.
- **Why:** `partsInStock = onHandParts(state, partId) > 0` is evaluated after the gate that already required `onHandParts >= 1`, so it is always true and the `'ordered'` branch is dead. It also means `repairDowntimeDays` is always called with `partsInStock: true`, so the parts-delay leg never applies to shop jobs.
- **Exact fix:** either remove the dead branch, or allow opening with ordered parts (recording `'ordered'` and deferring completion until arrival) if that is the intended workflow; do not leave a branch that cannot execute.
- **Positive regression scenario:** a shop job opened with an in-transit part must report `'ordered'` and refuse completion until arrival.
- **Negative regression scenario:** an in-stock part must report `'in_stock'` and keep today's downtime.

## Summary

Counts: Critical 0 · High 1 · Medium 2 · Low 4. All findings source-verified; none runtime-probed.
