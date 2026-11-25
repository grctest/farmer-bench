# Stage 7 — Profit and repeatability (labour-compliance farmer)

## Stage verdict

**Not verifiable.** Filing, PPE purchase and payroll repeat across years and penalties/injuries reach cash and herd/worker state, but a penalty-free paperwork strategy has no positive economic signal in scoring.

## Scope

Complete on-time filings, PPE purchase, payroll and a second annual cycle within the horizon; verify penalties/injuries and compliance costs reach cash or NAV; separate technical support from economic viability.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | All three tools M/A/E; Night passes repeat annually | source-verified |
| Provider schema / aliases | As stages 2, 4, 5 | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`, `labor-payroll.ts#laborPayrollToolEntries` | source-verified |
| Engine mutation | Filings/PPE/payroll records and cash persist across years; injuries affect worker/owner availability | source-verified |
| Scheduler / Night caller | `runNightDomainPasses`, `advanceLabourComplianceNight`, `payrollPenaltyNight` | source-verified |
| Persisted state / invariants | `penalizedYears` and `LabourFilingRecord.yearIndex` bound annual uniqueness; `assertStateInvariants` | source-verified |
| Observation | Labour deadlines in `observe-alerts.ts`; no compliance profit lever | source-verified |
| Ledger / NAV / scoring | Fines/premiums/PPE/wages post via `postLedgerEntry`; no compliance score bucket; published baseline seed 1 unprofitable | source-verified / committed-artifact (baseline only) |

## Positive path

A second annual cycle files both forms on time, re-buys PPE if needed and pays wages; `penalizedYears` prevents duplicate follow-ups and injuries are reduced by the PPE factor.

## Negative / guard path

Avoided penalties and injuries appear only as absent debits; there is no premium, score bucket or profit lever for compliance, so no source-only evidence shows a penalty-free season beating a control.

## Citations

`src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`, `docs/reference/scripted-year-baseline.json`.

## Evidence labels

Code claims source-verified; the published baseline is a committed-artifact and not evidence for this persona. No runtime probe was run.

## Stage findings

- LC-83-3 — High — no compliance-linked cash benefit, score bucket or `get_profit_levers` signal; add a signed compliance adjustment driven by filed-on-time years and zero penalties with a fixed-seed paired check.
