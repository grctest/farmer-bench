# Flower enterprise budget — entity readiness (re-run against current source)

Verdict: **Partially functional** (bottom-line loop incomplete). The flower enterprise, bunch units, grades and a cooler asset now exist; an enterprise-budget helper and a per-cut labour helper are present but have **no live callers**. The full per-cut cost stack, demand cap and agent-visible margin are not wired. Economics not evidenced.

Parameters: seed `'3'`, ruleset `standard`, default 365-day opening state, horizon 365 days + repeat season. No dispatcher probe authorized; runtime **not re-probed**. Evidence: **source-verified** / **committed-artifact**.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity/discovery | `stage-01-identity-and-discovery-of-enterprise-result.md` | Partial (FBE-01) |
| 2 Bunch revenue by grade | `stage-02-bunch-revenue-by-grade.md` | Partial (FBE-02) |
| 3 Seed/plug and fertility costs | `stage-03-seed-plug-and-fertility-costs.md` | Partial (FBE-02) |
| 4 Per-cut labour and cutter hire | `stage-04-per-cut-labour-and-cutter-hire.md` | Partial (FBE-04) |
| 5 Cooler/grading/packaging/cull | `stage-05-cooler-grading-packaging-cull-costs.md` | Partial |
| 6 Demand capacity and unsold bunches | `stage-06-demand-capacity-and-unsold-bunches.md` | Not supported (FBE-06) |
| 7 Single posting of cash/receivables | `stage-07-single-posting-cash-receivables.md` | Functional |
| 8 NAV and asset treatment | `stage-08-nav-and-asset-treatment.md` | Functional (FBE-05 fixed) |
| 9 Observation/auditability of margin | `stage-09-observation-and-auditability-of-margin.md` | Not supported (FBE-03) |
| 10 Failure modes and recovery | `stage-10-failure-modes-and-recovery.md` | Partial |
| 11 Profit, invariants, repeatability | `stage-11-profit-invariants-repeatability.md` | Not evidenced |

Findings: FBE-01..04, FBE-06 open; **FBE-05 now-fixed**. Details in `findings-and-fixes.md`.
