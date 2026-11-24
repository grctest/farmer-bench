# Stage 6 — Payroll and compliance (v4)

## Intended behavior

`lat.md/compliance-trade.md#Employment compliance and PPE` and `prompts/05-large-crew-multi-foreman-farmer.md` §3.6 require `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, payroll deadlines/penalties, comp claims and `buy_ppe`.

## Current state

**Works (source-verified, runtime not re-probed).** `pay_payroll` clears due markers on full payment (`src/farmbench/tools/registry/labor-payroll.ts:104-129`), so `payrollDueDay` is unset and `overdue` returns to 0 (CF-10 fixed). Payroll deadline/penalty, comp premium/claims, filings, PPE hazard factor and standing-duty Night attendance are real mutations/ledger postings (`src/farmbench/engine/labour-management.ts`, `labor-system.ts`, `labour-compliance.ts`). `src/farmbench/core/ids.ts#uniqueNoticeId` dedupes same-day labor notices; owner-only night passes remain in `src/farmbench/engine/labor-system.ts#runNightDomainPasses:538`. `undefined` tool args are stripped/validated before hashing (`src/farmbench/runner/dispatcher.ts`), closing the second CF-10 robustness trap.

**Broken/missing.** None in current source. The CF-5 late-pay/quit-link fix also makes payroll discipline materially affect attrition (stage 1). **Landed-change caveat (new):** withheld pay from failed critical reviews is now part of payroll — `src/farmbench/engine/labor-system.ts:799` calls `failedReviewWithholdingCents` (`src/farmbench/engine/labor.ts:170-188`) and `src/farmbench/tools/registry/labor-payroll.ts:165` sums `worker.withheldPayCents`; `get_worker_performance` reports the driving task ids (`src/farmbench/tools/registry/labor-performance.ts:130-134`). An agent must clear failed reviews with `verify_task` to release that pay.

## Fix

None; preserve payroll-clearing and robustness regressions.

## Verdict

Payroll and compliance are complete and correctly settled.
