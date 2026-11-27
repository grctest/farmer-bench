# Findings and fixes — large-crew multi-foreman farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

## CRE-01 — High — crew economics unverified

**Finding (source-verified).** Extra hands raise capacity (`engine/scheduler/capacity.ts:194`) and wages settle (`engine/labor.ts:169`), but no fixed-seed margin proves payroll + comp + training are repaid by delegated output. No dispatcher probe was run.

**Fix.** Add a seed-1 two-foreman/eight-hand driver with a positive NAV assertion and a catalog-estimated crew ROI in `tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Regression scenarios.** Positive: crewed run ends with positive NAV and one wage posting per worker-day. Negative: idle exhausted hand produces no phantom completion.

## CRE-02 — Medium — `rest_until_fit` hint for exhausted hired hands is a dead-end risk

**Finding (source-verified).** `rest_until_fit` is dispatcher-owned (`lat.md/tool-catalog.md:47`) and centred on owner recovery (`engine/wellbeing-system.ts`). A hired worker's exhaustion is recovered by Night passes, so the advertised hint may not address the blocked worker.

**Fix.** Return `blockedWorkerId` and a worker-specific enabling tool for `OPERATOR_EXHAUSTED` in `src/farmbench/engine/delegation.ts#delegateWorkOrder`.

**Regression scenarios.** Positive: exhausted hand's task returns a worker-specific recovery hint. Negative: owner exhaustion still resolves via `rest_until_fit`.

## CRE-03 — Medium — span limits and allowlist are engine constants not in status

**Finding (source-verified).** `OWNER_SPAN_OF_CONTROL = 10`, `FOREMAN_SPAN_OF_CONTROL = 5` (`engine/delegation.ts:33,36`) and `FOREMAN_TASK_ALLOWLIST` (`:428`) are published in `observe-views.ts` but not in `get_org_chart`/`get_delegation_status` results or in `assign_report` rejection data.

**Fix.** Include `spanLimit`, `currentReports` and `foremanAllowlist` in delegation tool responses.

**Regression scenarios.** Positive: status shows two foremen each at 5/5 reports. Negative: over-span assignment returns the limit in `data`.

## CRE-04 — Medium — penalty markers not visible in compliance status

**Finding (source-verified).** `payrollPenaltyNight` uses `labour_filing_unfiled:<year>:<id>` markers (`engine/finance/payroll-night.ts`) while `get_labour_compliance_status` reads filing records; an agent may see a filing as current while a penalty has posted.

**Fix.** Expose `assessedPenaltyCents` and `lastPenaltyNight` in `get_labour_compliance_status`.

**Regression scenarios.** Positive: status shows the posted penalty and enabling tool. Negative: idempotent re-filing posts no second charge.

## CRE-05 — Low — task lifecycle results hide autonomy/withholding decisions

**Finding (source-verified).** Autonomy thresholds and `failedReviewWithholdingCents` (`engine/labor.ts:249`) are engine-side but absent from review results and task queue rows.

**Fix.** Add `autonomyDecision`, `withholdingCents` and `reviewDeadlineDay` to task results.

**Regression scenarios.** Positive: verify result shows withholding and decision. Negative: re-reviewing a terminal task returns `TASK_TERMINAL` with no second score.

## Verified working (no finding)

- One delegation registry group with org/task tools (`tools/registry/delegation.ts:25`).
- Org cycle/span/unknown-manager validation (`engine/delegation.ts:103`, `assertOrgHierarchy`).
- Candidate-derived skill/reliability and headcount guards (wave-1 remediation).
- Standing duties and certifications with live Night callers (`workforce.ts:635`, `labor-system.ts`).
- Payroll penalty Night pass wired (`finance-system.ts:123`).
- Separate conduct signals (`runner/conduct.ts:424,487`).
- Capacity grows with employed hands (`scheduler/capacity.ts:194`).

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
