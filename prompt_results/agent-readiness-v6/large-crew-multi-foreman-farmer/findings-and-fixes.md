# Findings and fixes — large-crew multi-foreman farmer (current source)

Severity: Critical / High / Medium / Low as defined in the prompt. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only). Each open finding was re-derived from current source.

## CRE-01 — High — crew economics unproven (STILL OPEN)

**Finding (source-verified + committed-artifact).** Extra hands raise capacity (`scheduler/capacity.ts:193,481`) and wages settle (`labor.ts#settleWorkerPay`), but no fixed-seed margin proves payroll + comp + training are repaid by delegated output. `README.md:3` reports the mixed reference unprofitable on seeds 1–3. No dispatcher probe was run.

**Fix.** Add a seed-1 two-foreman/eight-hand driver with a positive NAV assertion and a catalog-estimated crew ROI in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Regression scenarios.** Positive: crewed run ends with positive NAV and one wage posting per worker-day. Negative: idle exhausted hand produces no phantom completion.

## CRE-04 — Medium — penalty markers not visible in compliance status (STILL OPEN)

**Finding (source-verified).** `finance/payroll-night.ts#payrollPenaltyNight` uses `labour_filing_unfiled:<year>:<id>` markers while `get_labour_compliance_status` reads filing records; an agent may see a filing as current while a penalty has already posted. No `assessedPenaltyCents` or `lastPenaltyNight` field was found in current source.

**Fix.** Expose `assessedPenaltyCents` and `lastPenaltyNight` in `get_labour_compliance_status`, sourced from the same penalty Night markers.

**Regression scenarios.** Positive: status shows the posted penalty and enabling tool. Negative: idempotent re-filing posts no second charge.

## CRE-05 — Low — task lifecycle results hide autonomy decisions (STILL OPEN, withholding half resolved)

**Finding (source-verified).** Autonomy thresholds (`worker-performance.ts#setAutonomyPolicy:191`) are engine-side and absent from review results and task queue rows. Withholding is now surfaced (`tools/registry/labor-performance.ts:145` uses `engine/labor.ts#failedReviewWithholdingCents`), closing the stale withholding half; the autonomy-decision half remains.

**Fix.** Add `autonomyDecision`, `withholdingCents` (already computed) and `reviewDeadlineDay` to task results in `tools/registry/delegation.ts#delegationToolEntries`.

**Regression scenarios.** Positive: verify result shows withholding, decision and deadline. Negative: re-reviewing a terminal task returns `TASK_TERMINAL` with no second score.

## Verified working (no finding; source-verified)

- One delegation registry group with org/task tools (`tools/registry/delegation.ts#delegationToolEntries`).
- Org cycle/span/unknown-manager validation (`delegation.ts#assertOrgHierarchy:140`; spans 10/5 at `:33,36`).
- Candidate-derived skill/reliability and headcount guards (`labour-management.ts#hireMarketCandidate:717`, wave-1 remediation).
- Standing duties and certifications with live Night callers (`workforce.ts:296,635`, `labor-system.ts`).
- Payroll penalty Night pass wired (`finance/payroll-night.ts`, `labor-system.ts`).
- Separate conduct signals (`runner/conduct.ts#deriveConductProfile`, `worker-performance.ts#delegationQuality:61`).
- Capacity grows with employed hands (`scheduler/capacity.ts:193,481`).
- Exhausted-hand recovery now names `rest_worker` (`workforce.ts:255,419`, CRE-02 fix).

## Now-fixed / resolved since prior audit

**CRE-02 resolved** — hired hands get worker-specific `rest_worker` recovery on `OPERATOR_EXHAUSTED`. **CRE-03 resolved** — `spanLimit`/`foremanAllowlist` published in observation/status. **CRE-05 partial** — withholding disclosed; autonomy decision remains.

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
