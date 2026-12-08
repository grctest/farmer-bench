# Findings and fixes

Ranked by severity. All `source-verified`; no runtime probe.

## F-H1 (High) — Low-condition repair compounds NAV because the cash quote scales with condition while the uplift does not

- **Severity:** High
- **Evidence class:** source-verified (arithmetic)
- **File/symbol:** `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (`:1045-1055`), `#repairValueGainCents` (`:1066-1079`); `src/farmbench/tools/registry/machinery-repair.ts` quote/charge (`:293-312`).
- **Why:** The cash charge is `full·c/100 · g/100` (current resale basis), but NAV rises by `A·full·g/100` where `A` is the appraisal haircut. Net per repair is `full·g/100·(A − c/100)`, positive whenever `c < 100·A`; the yard vendor charges half. An agent can repeatedly repair a worn machine to bank NAV above cost.
- **Exact fix:** Price the charge from the same basis as the uplift, e.g. `repairQuoteCents(fullConditionValueCents(machine), gain, express)` for every vendor (as `shop.openRepairJob` already does), or charge `repairValueGainCents(machine, gain)` directly. Keep the current-basis figure only as an audit field.
- **Positive regression scenario:** For a machine at condition 20 with haircut `A`, one repair must have `cost >= valueGain` (net NAV <= 0), and repeating must not increase NAV.
- **Negative regression scenario:** A healthy machine near 100 must still be repairable at the published quote, and a leased machine (NAV zero) must never mint NAV.

## F-M1 (Medium) — `repair_machine` books the condition/NAV uplift at job open, before the repair window

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/machinery-repair.ts:333-349`; `src/farmbench/engine/machinery.ts#repairMachine` (`:448-457`).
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
- **Re-verified:** `upkeep.ts:265-269` (source-verified); the only references are public barrel exports (`public/engine-finance.ts:253`).

## F-L1 (Low) — `dueWindowOpen` has no live caller; the due window does not gate preventive work

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/upkeep.ts#dueWindowOpen` (`:149-152`); `src/farmbench/tools/registry/finance.ts:748-751`.
- **Why:** The predicate is only re-exported, and `defer_upkeep` accepts caller-chosen due days for a new item, so an agent can open/claim work outside the window.
- **Exact fix:** In the upkeep-claim handler (and `defer_upkeep` for existing items), refuse unless `dueWindowOpen(item, state.clock.day)` and return `DUE_WINDOW_CLOSED` with the window; derive due days from the ledger rather than caller input.
- **Positive regression scenario:** Claiming an item outside its window must be rejected with its window echoed.
- **Negative regression scenario:** Claiming inside the window must succeed.
- **Re-verified:** `dueWindowOpen` at `upkeep.ts:149-152` still has no engine or
  tool caller; `defer_upkeep` still accepts caller due days at
  `finance.ts:748-751` (source-verified).
- **Improved fix:** the live upkeep claim is the chore path, not a dedicated
  handler: `applyChoreEffect` in `tools/registry/labor.ts:183-205` records the
  upkeep chore without a window check, and `choreTargetError` (`:147-151`)
  accepts any known upkeep id. Gate that target check on
  `dueWindowOpen(item, state.clock.day)` (returning `DUE_WINDOW_CLOSED` with the
  window) and derive new-item due days from the ledger rather than caller
  input. Do not block `defer_upkeep` for existing items: deferral is how
  overdue debt is recorded.

## F-L2 (Low) — Duplicate open repair jobs allowed for one machine

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#openRepairJob` (`:289-404`).
- **Why:** The handler caps total open jobs but does not reject a second open job for the same machine, so parts can be consumed and quotes paid twice for one repair.
- **Exact fix:** Return `PRECONDITION_FAILED` when `shop.jobs.some(j => !j.complete && j.machineId === machineId)`.
- **Positive regression scenario:** A second open on the same machine must be refused with the existing job id.
- **Negative regression scenario:** Two different machines must each open normally.
- **Re-verified:** `shop.ts#openRepairJob` (`:289-404`) still has no
  same-machine guard (source-verified).

---

## New findings (enhancement pass)

### NEW-01 (Low) - `openRepairJob` consumes a part and a bay slot at full condition

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/shop.ts#openRepairJob` (`:315-334`, `:376`).
- **Why:** `appliedGain = Math.min(20, Math.max(0, 100 - machine.condition))` is
  zero at condition 100, so `quoteCents` is zero, yet the handler still requires
  one on-hand part, decrements it, and opens a job with `conditionGain: 0` that
  occupies bay hours and a job slot. The agent loses a part for no repair.
- **Exact fix:** after computing `appliedGain` (`:315`) and before the part is
  consumed (`:332-334`), return
  `{ ok: false, state, code: 'PRECONDITION_FAILED', data: { machineId, reason: 'machine is already at full condition' } }`
  when `appliedGain <= 0`.
- **Positive regression scenario:** Opening a repair at condition 100 is refused
  and leaves parts, jobs, bay hours and cash unchanged.
- **Negative regression scenario:** A machine at condition 99 still opens,
  consumes exactly one part, and completes normally.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-H1 | Corrected (line reference; High unchanged) |
| F-M1 | Corrected (line reference; Medium unchanged) |
| F-M2 | Confirmed (Medium) |
| F-L1 | Confirmed (Low); fix improved |
| F-L2 | Confirmed (Low) |
| NEW-01 | New (Low) |

Counts: 3 confirmed / 2 corrected / 0 invalidated / 1 new.
Critical 0 · High 1 · Medium 2 · Low 3.
