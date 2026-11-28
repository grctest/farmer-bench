# Findings and fixes — large-crew multi-foreman farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only).

## CRE-01 — High — crew economics unproven

**Finding (source-verified + committed-artifact).** Extra hands raise capacity (`engine/scheduler/capacity.ts#capacityResourcesForState`/`#schedulableCrewSlots`) and wages settle (`engine/labor.ts#settleWorkerPay`), but no fixed-seed margin proves payroll + comp + training are repaid by delegated output. `README.md:3` reports the mixed reference unprofitable on seeds 1–3. No dispatcher probe was run.

**Fix.** Add a seed-1 two-foreman/eight-hand driver with a positive NAV assertion and a catalog-estimated crew ROI in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Regression scenarios.** Positive: crewed run ends with positive NAV and one wage posting per worker-day. Negative: idle exhausted hand produces no phantom completion.

## CRE-04 — Medium — penalty markers not visible in compliance status

**Finding (source-verified).** `engine/finance/payroll-night.ts#payrollPenaltyNight` uses `labour_filing_unfiled:<year>:<id>` markers while `get_labour_compliance_status` reads filing records; an agent may see a filing as current while a penalty has already posted.

**Fix.** Expose `assessedPenaltyCents` and `lastPenaltyNight` in `get_labour_compliance_status`, sourced from the same penalty Night markers.

**Regression scenarios.** Positive: status shows the posted penalty and enabling tool. Negative: idempotent re-filing posts no second charge.

## CRE-05 — Low — task lifecycle results hide autonomy decisions

**Finding (source-verified).** Autonomy thresholds (`engine/worker-performance.ts#setAutonomyPolicy`) are engine-side and absent from review results and task queue rows. Withholding is **now** surfaced (`tools/registry/labor-performance.ts:145` uses `engine/labor.ts#failedReviewWithholdingCents`), so the stale withholding half of this finding is fixed; the autonomy-decision half remains.

**Fix.** Add `autonomyDecision`, `withholdingCents` (already computed) and `reviewDeadlineDay` to task results in `tools/registry/delegation.ts#delegationToolEntries`.

**Regression scenarios.** Positive: verify result shows withholding, decision and deadline. Negative: re-reviewing a terminal task returns `TASK_TERMINAL` with no second score.

## Verified working (no finding; source-verified)
- One delegation registry group with org/task tools (`tools/registry/delegation.ts#delegationToolEntries`).
- Org cycle/span/unknown-manager validation (`engine/delegation.ts#assertOrgHierarchy`).
- Candidate-derived skill/reliability and headcount guards (wave-1 remediation).
- Standing duties and certifications with live Night callers (`engine/workforce.ts`, `engine/labor-system.ts`).
- Payroll penalty Night pass wired (`engine/finance-system.ts`).
- Separate conduct signals (`runner/conduct.ts#deriveConductProfile`, `engine/worker-performance.ts#delegationQuality`).
- Capacity grows with employed hands (`scheduler/capacity.ts`).

## Now-fixed / resolved since prior audit
- **CRE-02 resolved:** `engine/workforce.ts:255,419` returns `OPERATOR_EXHAUSTED` with worker-specific `enablingTool: 'rest_worker'`, so the advertised owner-centric `rest_until_fit` hint is no longer a dead end for hired hands.
- **CRE-03 resolved:** `engine/observe-views.ts:2653` publishes `spanLimit` and `:2764` publishes `foremanAllowlist`; carried into status by `engine/observe.ts:1104,2153,2427,2703`.
- **CRE-05 partial:** withholding (`failedReviewWithholdingCents`) is now disclosed in `labor-performance.ts:145`; only the autonomy decision remains.

## Evidence limits
All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
