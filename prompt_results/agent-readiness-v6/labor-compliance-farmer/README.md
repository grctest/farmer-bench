# labour-compliance farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — filings, PPE hazard discount, payroll and Night follow-ups are live with live callers; an unfiled record is still charged twice by two Night passes, PPE quantity above the employed-head cap has no protective effect and is not disclosed by `buy_ppe`, and the third applicator filing is always on**. Economic viability is **Not verifiable without a fixed-seed season**.

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Persona
A paperwork-clean employer filing every employment form on time, stocking PPE that cuts Night injury rolls, and settling payroll inside deadlines. Employment paperwork is the whole edge.

## Scope
Filings, PPE and payroll compliance only. Skill development, safety exposure management, hiring-market timing and marketing are out of scope except where a filing decision directly changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| Orientation | stage-1-orientation.md | Fully functional |
| Filings | stage-2-filings.md | Fully functional |
| Follow-ups | stage-3-follow-ups.md | Not functional |
| PPE | stage-4-ppe.md | Partially functional |
| Payroll | stage-5-payroll.md | Fully functional |
| Scope limits | stage-6-scope-limits.md | Partially functional |
| Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with open/resolved status, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `LABOUR_FILING_REQUIREMENTS / fileLabourFiling / advanceLabourComplianceNight / labourFollowUpPenaltyCents` | `src/farmbench/engine/labour-compliance.ts (:51, :342-435)` |
| `compliancePenaltyCents` | `src/farmbench/engine/compliance-system.ts` |
| `PPE_PROFILES / buyPPE / ppeHazardFactor / usablePPEQuantity` | `src/farmbench/engine/labour-compliance.ts (:142-179, :441-495)` |
| `settleWorkerPay / failedReviewWithholdingCents` | `src/farmbench/engine/labor.ts` |
| `PAYROLL_DEADLINE_DAYS / payrollPenaltyCents / workersCompPremiumCents` | `src/farmbench/engine/labour-management.ts` |
| `evaluateWorkSafety / safetyHazardRate / recordSafetyIncident / safetyIncidentRate` | `src/farmbench/engine/safety.ts, safety-system.ts` |
| `createLaborSystem / runNightDomainPasses / rollInjury` | `src/farmbench/engine/labor-system.ts` |
| `payrollPenaltyNight` | `src/farmbench/engine/finance/payroll-night.ts (:19-56)` |
| `laborPayrollToolEntries / complianceToolEntries` | `src/farmbench/tools/registry/labor-payroll.ts, compliance.ts (:816, :860, :882-884)` |
| `buildObservation / postLedgerEntry / scoreFarmRun / assertStateInvariants` | `src/farmbench/engine/observe.ts (:2702), ledger.ts (:141), scoring.ts (:968), state/invariants.ts (:115)` |

## Re-run summary
Open findings carried forward (source-verified): **3**. Now-fixed/resolved since `b22a8a34`: **0** (none). Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 1, Low 1. Resolved since prior audit: F1.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
