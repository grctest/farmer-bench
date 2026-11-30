# Large-crew farmer with multiple foremen — agent-readiness re-audit (current source)

**Overall verdict: Partially functional. Technical support: strong for org/delegation/payroll mechanics. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.

Re-run re-derived the loop from current `src/` and `lat.md/` by direct reads. Recorded persona parameters: **seed 1–3 (reference only), ruleset `standard`, opening scenario scripted crop-and-layer, horizon 365 days**; no two-foreman/eight-hand driver exists, so no crew ROI is claimed.

## Stage index (section 3 of the prompt)

| Stage | File | Verdict | Top finding |
|---|---|---|---|
| 1. Hiring | `stage-1-hiring.md` | Fully functional (technical) | CRE-01 |
| 2. Org design | `stage-2-org-design.md` | Fully functional (technical) | CRE-01 |
| 3. Crew configuration | `stage-3-crew-configuration.md` | Fully functional (technical) | CRE-01 |
| 4. Delegation | `stage-4-delegation.md` | Fully functional (technical) | CRE-02 (resolved) |
| 5. Task lifecycle | `stage-5-task-lifecycle.md` | Partially functional | CRE-05 |
| 6. Payroll and compliance | `stage-6-payroll-and-compliance.md` | Partially functional | CRE-04 |
| 7. Outcome | `stage-7-outcome.md` | Not verifiable | CRE-01 |

## Finding summary

**3 open findings — CRE-01 High; CRE-04 Medium; CRE-05 Low (autonomy half)** Full fixes and regression scenarios in `findings-and-fixes.md`.

## Now-fixed / no-longer-reproducing items

**CRE-02 resolved (prior wave, re-confirmed):** `workforce.ts:255,419` returns `OPERATOR_EXHAUSTED` with a worker-specific `enablingTool: 'rest_worker'`, so the advertised hint is no longer a dead end for hired hands. [source-verified]

**CRE-03 resolved (prior wave, re-confirmed):** `observe-views.ts:2393` publishes `spanLimit`, `:2505` publishes `foremanAllowlist`, carried into status via `observe.ts:1147,2208,2758,3071`. [source-verified]

**CRE-05 partial:** withholding is disclosed (`tools/registry/labor-performance.ts:145` uses `engine/labor.ts#failedReviewWithholdingCents`); only the autonomy-decision half remains open. [source-verified]

## Evidence limits

No runtime probe, no `bun test`, no full check chain. Crew profitability is not established by the dated mixed-enterprise reference.

## Renewal (current source, 2026-11-30)

**Core gaps:** 3 open findings — CRE-01 High; CRE-04 Medium; CRE-05 Low (autonomy half). CRE-02/03 + CRE-05 withholding resolved.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
