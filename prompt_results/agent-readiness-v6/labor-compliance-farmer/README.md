# labour-compliance farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — filings, PPE hazard discount, payroll and Night follow-ups are live with live callers; an unfiled record is charged twice by two Night passes, and PPE quantity above the employed-head cap has no protective effect**. Economic viability is **Not verifiable without a fixed-seed season**.

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Persona
An agent filing every employment form on time, stocking PPE that measurably cuts Night injury rolls, and settling payroll inside deadlines. It does not develop skills or manage safety exposure beyond PPE.

## Scope
Filings, PPE and payroll compliance only. Skill development, safety exposure management, hiring-market timing and marketing are out of scope except where a filing decision changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| 1 Orientation | stage-1-orientation.md | Fully functional |
| 2 Filings | stage-2-filings.md | Fully functional |
| 3 Follow-ups | stage-3-follow-ups.md | Not functional |
| 4 PPE | stage-4-ppe.md | Partially functional |
| 5 Payroll | stage-5-payroll.md | Partially functional |
| 6 Scope limits | stage-6-scope-limits.md | Partially functional |
| 7 Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage, and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `LABOUR_FILING_REQUIREMENTS / fileLabourFiling / advanceLabourComplianceNight / labourFollowUpPenaltyCents / PPE_PROFILES / buyPPE / ppeHazardFactor / usablePPEQuantity` | `src/farmbench/engine/labour-compliance.ts (:51, :40, :162, :168, :396, :495)` |
| `compliancePenaltyCents` | `src/farmbench/engine/compliance-system.ts` |
| `settleWorkerPay / failedReviewWithholdingCents` | `src/farmbench/engine/labor.ts` |
| `PAYROLL_DEADLINE_DAYS / payrollPenaltyCents / workersCompPremiumCents` | `src/farmbench/engine/labour-management.ts` |
| `evaluateWorkSafety / safetyHazardRate / recordSafetyIncident` | `src/farmbench/engine/safety.ts` |
| `safetyIncidentRate` | `src/farmbench/engine/safety-system.ts` |
| `createLaborSystem / runNightDomainPasses / rollInjury` | `src/farmbench/engine/labor-system.ts` |
| `payrollPenaltyNight` | `src/farmbench/engine/finance/payroll-night.ts` |
| `laborPayrollToolEntries / complianceToolEntries` | `src/farmbench/tools/registry/labor-payroll.ts:15 / compliance.ts:446` |

## Re-run summary
Findings carried forward (all re-verified source-verified): 3. Now-fixed/resolved: see `findings-and-fixes.md`. Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).
