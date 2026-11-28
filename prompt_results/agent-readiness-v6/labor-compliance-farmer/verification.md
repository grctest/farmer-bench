# Verification — labour-compliance farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Dispatcher and shared-infrastructure chain
Dispatcher chain (source-verified): `TOOL_REGISTRY` (`tools/registry.ts:578`) → `providerVisibleTools` (`:736`) / `exportToolSchemas` (`:802`) → `availableToolsForState` (`:714`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:325`) → `invokeTool` (`runner/dispatcher.ts:835`). `buildObservation` is at `engine/observe.ts:2377`; `postLedgerEntry` at `engine/ledger.ts:141`; `scoreFarmRun` / `computeDetailedNav` at `engine/scoring.ts:968` / `:1484`; `assertStateInvariants` at `engine/state/invariants.ts:106`.

## Symbol-location audit (current owners)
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

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all findings + matrix rows | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-27 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized/run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

Exposed: `laborPayrollToolEntries:15` (`pay_payroll`, `set_workers_comp`) and `complianceToolEntries:446` (`file_labour_compliance`, `buy_ppe`, `get_labour_compliance_status`) with aliases. Reachable: `M/A/E` phases, cash, filing deadlines. Executed: handlers call `fileLabourFiling`/`buyPPE`/`settleWorkerPay`; Night `advanceLabourComplianceNight`, `payrollPenaltyNight`, `runNightDomainPasses`. Effective: PPE presence-based hazard discount (F2); double unfiled charge (F1). Observable: status/alerts show deadlines/PPE/payroll. Settled: fines/payroll post once per authority but duplicated across two passes (F1). Repeatable: second annual cycle structurally available; economics not re-probed.

## Probe limitations
Runtime behavior, one-seed profitability, and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Filings, PPE and payroll compliance only. Skill development, safety exposure management, hiring-market timing and marketing are out of scope except where a filing decision changes them.
