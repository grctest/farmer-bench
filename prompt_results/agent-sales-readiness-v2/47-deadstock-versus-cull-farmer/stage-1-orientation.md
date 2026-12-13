# Stage 1 - Orientation

Question: does `buildObservation` surface deadstock, disposal deadlines and live cull candidates distinctly?

## What works

- `buildObservation` publishes a `disposal` slice derived from each herd's death movements: `herdId`, `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath` and `enablingTool: manage_livestock` (`src/farmbench/engine/observe-views.ts:1155-1190`; field declared at `src/farmbench/engine/observe.ts:2004-2005`).
- A separate cull slice lists live cull candidates with `cullClass`, `monthsLate`, `reason`, `readQuoteCentsPerHead` and `enablingTool: manage_livestock action:sell` (`observe-views.ts:1120-1155`), so deadstock and saleable culls are distinct records, not one conflated number.
- The deadline is condition-scaled in observation: `deadStockConditionSeverity({healthPct, diseaseSeverity})` then `deadStockDeadlineHours(severity)` (`observe-views.ts:1170-1176`), matching the 24-72 h published window.
- Withdrawal causes and sale blocks are also surfaced through the herd detail (`herdWithdrawalClocks`, `withdrawalCauseView`), which helps an agent distinguish "sick but alive" from "dead".

## What is broken or missing

- The disposal slice reports `disposed` as a boolean computed from any dispose task on or after the latest death day, but does not report the fine/charge already accrued or the pending compounding charge; an agent sees the deadline but not the running cost. This is informational, not a settlement gap.

## Fix

Add `compoundingChargeCents` and `outbreakPressure` from `disposalCompoundingPreview(herd, clockOrdinal)` (`src/farmbench/engine/livestock-husbandry.ts:1601-1635`) to the disposal slice so the orientation surface shows the money at risk.
