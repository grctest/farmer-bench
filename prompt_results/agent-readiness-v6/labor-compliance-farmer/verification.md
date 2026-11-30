# Verification — labour-compliance farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Dispatcher and shared-infrastructure chain
Dispatcher chain (source-verified on 2026-11-29): `TOOL_REGISTRY` (`tools/registry.ts:579`) → `providerVisibleTools` (`:741`) / `exportToolSchemas` (`:807`) → `availableToolsForState` (`:715`) → `validateToolArgs` (`runner/tool-validation.ts:43`) / `normalizeToolArgKeys` (`tools/registry-types.ts:357`) → `invokeTool` (`runner/dispatcher.ts:901`). Shared infrastructure: `buildObservation` (`engine/observe.ts:2702`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` / `computeDetailedNav` (`engine/scoring.ts:968` / `:1484`), `assertStateInvariants` (`engine/state/invariants.ts:115`).

## Symbol-location audit (current owners)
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

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all open findings + every matrix row | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-28 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized or run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

Exposed: filing/PPE/payroll tools with aliases, phases and result codes present. Reachable: cash and employed-worker prerequisites. Executed: `advanceLabourComplianceNight`, `payrollPenaltyNight`, `settleWorkerPay` and safety rolls run. Effective: PPE presence discounts hazards, but quantity beyond cap has no effect and is undisclosed (F2); filing penalties are duplicated across two Night passes (F1). Observable: status shows filings, PPE allocation and obligations, plus a third applicator deadline (F3). Settled: duplicate `fines` lines possible (F1). Repeatable: second annual cycle structurally present; economics not re-probed.

## Resolved-item verification
- None.

## Probe limitations
Runtime behavior, one-seed profitability and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Filings, PPE and payroll compliance only. Skill development, safety exposure management, hiring-market timing and marketing are out of scope except where a filing decision directly changes them.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/labour-compliance.ts:388 and engine/finance/payroll-night.ts:35 share the same unfiled-filing dedup marker. New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/finance-system.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
