# Stage 6 — Complication costs

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do complication treatment records, follow-up deadlines, withdrawal, health/condition loss, extra cash postings and recovery paths work?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` complication branch (line ~283-300) |
| Written | `recordTreatment(...)` with id `proc-<year>-<herd>-<procedure>-<sequence>` and withdrawal ticks; procedure record with `followUpDueDay: clock.day + COMPLICATION_WITHDRAWAL_DAYS`, `withdrawalTicks`, `complicationCostCents`; second ledger posting for 50% extra cost |
| Withdrawal gate | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` → `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` blocks live and product sales
| Follow-up | `followUpDueDay` is written (`routine-husbandry.ts:293`) and declared (`HusbandryProcedureRecord`, line 20) but **no reader** exists in `src/` |
| Welfare/health | welfare score drops with a complication record; treatment withdrawal blocks sale
| Persisted state | procedures and treatments bounded (20 procedures; treatment list)
| Ledger/NAV | complication cost posts; reduced sale multiplier
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable **partial** (withdrawal is visible, follow-up deadline is not); Settled pass; Repeatable pass.

## Gap (RP-02)
There is no alert, tool or observation that reads `followUpDueDay`; an agent cannot discover when the complication review is due. Fix in [findings-and-fixes.md](findings-and-fixes.md).
