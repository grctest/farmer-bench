# Stage 6 — Payroll and compliance

Intended behavior: the agent pays wages before the 7-day deadline, sets workers' comp coverage, files employment paperwork, buys PPE, and avoids compounding penalties and injury costs (`lat.md/machinery-labor.md#Hiring, morale, and comp`, `lat.md/compliance-trade.md#Employment compliance and PPE`).

## What works now

- **`pay_payroll` is a real settlement with premiums.** `src/farmbench/tools/registry/labor-payroll.ts:14-146` validates the amount, charges covered hands a workers' comp premium to `insurance`, posts wages to `labor`, and debits cash. **Seed-1 probe:** after one hired hand accrued 16,000c, `pay_payroll` returned `paidCents: 16000, premiumCents: 960, remainingPayableCents: 0, coveredHands: 1`.
- **CF-10a is fixed — no stale due markers on full payment.** When `remaining === 0`, the patch written by `pay_payroll` omits `payrollDueDay`/`payrollDueYearIndex` and sets `payrollOverdueDays: 0` (`labor-payroll.ts:104-129`); because the `labour` object is replaced wholesale, the omitted markers are cleared. Probe confirmed `payrollDueDay: undefined` and `overdue: 0` immediately after payment. The Night pass independently clears markers when `wagesPayable === 0` (`src/farmbench/engine/labor-system.ts:840-862`).
- **Deadlines and penalties are real.** `PAYROLL_DEADLINE_DAYS = 7` and `payrollPenaltyCents` (`src/farmbench/engine/labour-management.ts:529,727`); the Night pass ages `payrollOverdueDays` and quotes (never posts) the compounding penalty (`labor-system.ts:848-866`), which finance posts. Payroll is intentionally tool-settled (`:867-871`).
- **Workers' comp is functional end-to-end.** `set_workers_comp` writes the seam flag (`labor-payroll.ts:147-206`); injury rolls in the Night pass build comp claims (`labor-system.ts:705-717`) priced by `workersCompClaimCents` (`:797-803`) with farm cost by `workersCompFarmCostCents`, posting to insurance/cash (`:806-836`). The coverage default on hire is `true` (`src/farmbench/tools/registry/labor.ts:277-278,318`).
- **Employment filings and PPE are real seams.** `LABOUR_FILING_REQUIREMENTS` with daily penalties (`src/farmbench/engine/labour-compliance.ts:38`), `fileLabourFiling` pricing lateness immediately (`:126`), `advanceLabourComplianceNight` charging a bounded follow-up (`:214`), `buyPPE` stocking equipment (`:267`), and `ppeHazardFactor` scaling both worker and owner injury rolls (`:112`; consumed at `labor-system.ts:312,690`). Tools `file_labour_compliance`, `buy_ppe`, `get_labour_compliance_status` expose the surface. Probe: `get_labour_compliance_status` returned the published requirements (minimum-wage report due day 60, guest-worker plan due day 120, etc.).
- **CF-10b is fixed — no crash on `undefined` args.** `idempotencyKey` strips undefined values recursively (`src/farmbench/runner/dispatcher.ts:745-798`) and `invokeToolCore` rejects any undefined argument with `VALIDATION_ERROR` before hashing (`:985-999`). Probe: `invokeTool(session, 'get_worker_performance', {workerId: undefined})` returned `VALIDATION_ERROR` with message "tool args must not contain undefined values" instead of throwing.

## What is broken or missing now

- No functional defect remains in this stage. Residual observations:
  - `file_labour_compliance` and `buy_ppe` are `M/A/E`-phase mutations and are correctly blocked during reflection/phase gates; the agent must call them in an interactive phase. The probe saw `PHASE_NOT_ALLOWED` while in reflection, which is expected.
  - Wages accrue from both work orders and chores; a crew that is hired but idle still accrues pay at Night, so the profitability risk is real (CF-11), not a payroll bug.
  - The reported `resignationRisk` in `get_worker_performance` includes a late-pay term (stage 1), but the Night quit roll does not consume it (CF-5 residual).

## Exact fixes

- No required fix. Keeping the due-marker clearing in `labor-payroll.ts:104-129`, the undefined-arg guards in `dispatcher.ts:745-798,985-999`, and the Tool-only payroll settlement in `labor-system.ts:867-871` preserves all verified behavior.

**Stage verdict:** exposed, reachable, functional. Payroll settlement, deadlines/penalties, workers' comp claims, filings and PPE all mutate state and post to the ledger; both v1 robustness traps are closed.
