# 87 Stage 7 — Profit

Gate: **Partial** (source-verified). All labour economics reach cash/NAV once on their designed paths; persona profitability **not established**.

## Evidence matrix

| Flow | Finding | Evidence |
|---|---|---|
| Hiring | surge+upcharge+urgency premium to labor/cash at hire | `labor.ts:660-693` |
| Capacity | hired hands create scheduler slots via `capacityResourcesForState`; ramp factor reciprocal | `scheduler/capacity.ts:378` |
| Wages | Night accrual → payable; `settleWorkerPay` (with review withholding) | `labor-system.ts:1221-1241` |
| Payroll | wages+premium posted by tool; late fines incremental Night | stage 5 |
| Comp | claims posted Night insurance/cash | stage 5 |
| Emergencies | public tool posts; Night caller does not (stage 6) | ibid. |
| NAV | cash/ledger truth consumed by scoring (existence); no labour-specific NAV bucket claimed | `scoring.ts` symbols |
| Second peak | pool re-seeds weekly by weekIndex; no exhaustion (stage 2 flaw) | `labor.ts:374` |
| Year boundary | due stamps use yearIndex-aware elapsed; assessed penalty persists (stage 5 flaw) | `labour-ramp.ts:48-50` pattern |

## Counterfactual (source-derived only)
Thin vs timely crew effects are all mediated by schedulable hours, fatigue, quit rolls and wage bills — no direct "timely hiring bonus" term found. Caller-defeatable market terms (stage 2) mean a gaming agent's economics are *better* than designed; an honest agent's are as modelled. No profitability claim made.
Runtime not re-probed; economic viability **not established**.
