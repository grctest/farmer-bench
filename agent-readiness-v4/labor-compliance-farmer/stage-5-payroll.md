# Stage 5 — Payroll (v4)

**Works now.** `PAYROLL_DEADLINE_DAYS = 7` (`src/farmbench/engine/labour-management.ts:534`), `payrollPenaltyCents` (`:732`) compounds on late pay, and `pay_payroll` settles wages plus the 6% comp premium through a balanced posting (`src/farmbench/engine/finance/payroll-night.ts:13-60`, `src/farmbench/tools/registry/labor-payroll.ts`). The worker hire path and fallbacks are reachable.

**Still-open (LC-7).** `payrollDueDay` is not a named deadline with an enabling tool in `observe-alerts.ts`, so a 7-day pay run is invisible unless the agent reads labour state. There is no filing gate on `hire_worker`. Source-verified, runtime not re-probed.

**Fix.** Add a `payroll` deadline with `enablingTool:'pay_payroll'`; optionally gate hiring on a current-year filing; see `findings-and-fixes.md#LC-7`.
