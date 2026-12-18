# Stage 4 — Breakdown hazard

Question: does the risk convert into actual breakdowns?

## What works

- **source-verified** `breakdownHazard(machine, hours)` (`machinery.ts:301-311`) is
  `min(0.25, 0.01 + 0.15 * conditionFactor * hoursFactor)` and
  `machineBreakdownProbability(base, { inRegime, neglectUplift, coldRisk })`
  (`machinery.ts:317-335`) adds neglect (regime-gated) and cold (not regime-gated), each time
  capped at 0.6.
- **source-verified** the result is rolled per worked machine-tick with `rollBreakdown`
  (`machinery-system.ts:476-483`, `machinery.ts:446-463`), discounted by issued PPE
  (`ppeHazardFactor`). A hit sets `outOfService`, `readyTick`, `partsStatus` and a workshop job,
  and the bound order is paused with reason `machine breakdown`
  (`machinery-system.ts:484-509,531-570`). Repair auto-resumes the paused ids recorded in
  `repairResumeWorkOrderIds` (`lat.md/machinery-labor.md:15`).
- **source-verified** the cold uplift is applied to the header branch too: the ternary at
  `machinery-system.ts:423-427` only chooses the base hazard (`headerBreakageHazard` vs
  `breakdownHazard`); `coldRisk` is passed in the common options object. The previous report's
  claim that headers never receive cold risk is **not true in this checkout**.
- **source-verified** the uncommitted remediation improves the breakdown record: `readyTick` now
  comes from the real `machineRepairQuote` (`machinery-system.ts:487-505`) instead of
  `condition < 20 ? 5 : 2`.

## Gaps

- **source-verified** the breakdown carries no cause. `coldStartRiskPct` is stamped on the machine,
  but neither the machine record nor the pause notice distinguishes cold from wear, neglect or a
  structural tillage break; the agent cannot tell whether winter diesel or a repair was the right
  response. (Previous finding F6 still present.)
- **source-verified** a "cold-start failure" is not a distinct event: cold risk only raises the
  same generic breakdown probability. There is no failed-start state, no refused ignition, and no
  separate settlement.
- **source-verified** the roll repeats per phase (see stage 3), so the cold uplift is applied three
  times per working day.
- **source-verified** a breakdown emits no machine-level notice of its own; it is visible only as
  `outOfService` in status, a paused order, and (for an operator pause) an observation alert that
  names `repair_machine` and `activate_work_order` (`lat.md/tools.md:33`).

## Fix

- `src/farmbench/engine/machinery.ts#machineBreakdownProbability`: return (or alongside the
  probability, compute) a `breakdownCause` from the dominant uplift, and stamp
  `breakdownCause: 'cold' | 'wear' | 'neglect' | 'structural'` on the machine in
  `machinery-system.ts` with it echoed in the pause notice and the repair quote.
- Move the cold contribution to one roll per machine-day (stage 3 fix) so a breakdown cannot be
  triple-charged.
