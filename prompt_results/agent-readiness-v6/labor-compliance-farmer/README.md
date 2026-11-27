# Labour-compliance farmer — agent-readiness audit (v6)

Overall verdict: **Partially functional**. Technical support: **partially functional** — filings, PPE hazard discount, payroll and Night follow-ups are live with live callers; but an unfiled record is charged twice by two Night passes, and PPE quantity above the employed-head cap has no effect. Economic viability: **Not verifiable** without a fixed-seed season.

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

Scope: filings, PPE and payroll compliance only. Skill development, safety exposure management and hiring-market timing are out of scope except where a filing changes them.

## Stages
| # | Stage | File | Technical verdict |
|---|---|---|---|
| 1 | Orientation | stage-1-orientation.md | Fully functional |
| 2 | Filings | stage-2-filings.md | Fully functional |
| 3 | Follow-ups | stage-3-follow-ups.md | Not functional (double charge) |
| 4 | PPE | stage-4-ppe.md | Partially functional |
| 5 | Payroll | stage-5-payroll.md | Partially functional |
| 6 | Scope limits | stage-6-scope-limits.md | Fully functional |
| 7 | Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

Supporting: findings-and-fixes.md, verification.md.

## Current symbol owners
`engine/labour-compliance.ts`: `LABOUR_FILING_REQUIREMENTS:51`, `ppeHazardFactor:168`, `fileLabourFiling:234`, `advanceLabourComplianceNight:342`, `buyPPE:441`, `labourFollowUpPenaltyCents:40`, `PPE_PROFILES:132`. `engine/compliance-system.ts#compliancePenaltyCents:5`; `engine/labor.ts#settleWorkerPay:169`, `#failedReviewWithholdingCents:249`; `engine/labour-management.ts#PAYROLL_DEADLINE_DAYS:578`, `#payrollPenaltyCents:776`, `#workersCompPremiumCents:792`; `engine/safety.ts#evaluateWorkSafety:70`, `#safetyHazardRate:19`, `#recordSafetyIncident:160`; `engine/safety-system.ts#safetyIncidentRate:7`; `engine/labor-system.ts#createLaborSystem:719`, `#runNightDomainPasses:678`, `#rollInjury:184`; `engine/finance/payroll-night.ts#payrollPenaltyNight:19` (called `finance-system.ts:123`); registries `tools/registry/compliance.ts:446`, `tools/registry/labor-payroll.ts:15`.
