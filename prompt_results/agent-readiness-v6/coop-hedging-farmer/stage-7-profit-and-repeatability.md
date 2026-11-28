# Stage 7 — Profit and repeatability

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All settlement and read tools used for reconciliation resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Patronage, contract, option and negotiation cycles are repeatable through public tools. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `advanceFinancialLifecycles` and Night settlement passes run in `runNightDomainPasses`. | src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles | source-verified | Pass |
| Effective | Margin/receivable/co-op NAV buckets are computed by `scoreFarmRun`; the residual F21-03 quantity fallback can misstate a negotiated sale. | src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Partial |
| Observable / recoverable | `buildObservation` publishes deadlines and standing changes. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Invariants validated at commit; no year-boundary run executed. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | No fixed-seed run executed; committed baseline unprofitable on seeds 1–3; persona economics unproven. | docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: technical loops are wired, but economics are unverified and F21-03 remains.

## Findings touching this stage

- **F21-03 (Low)** can distort a negotiated sale's realized revenue.
