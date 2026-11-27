# Stage 7 — Profit and repeatability

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**, **committed-artifact**.

## Scope

Reconcile patronage, contract receipts, hedge P&L, margins, fees, and liabilities in both NAV bases; repeat a contract/position cycle and test default, shortfall, expiry, and insufficient-cash recovery through day 365.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | all marketing tools registered once | — |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | schemas admit handler args |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool` | traced, not executed |
| Handler | finance/markets/advanced invokes | route to engine |
| Engine mutation | `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/marketing-contracts.ts`, `src/farmbench/engine/options.ts`, `src/farmbench/engine/market-system.ts` | repeatable cycles with annual stamps |
| Scheduler / Night caller | `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Night settlement/lifecycle |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | valid across ticks |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | positions/receivables visible |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav` | co-op equity, margin, receivables buckets |

## Positive path

A second forward contract or option cycle in a later window passes annual gates; default haircut, shortfall penalty, and expiry loss settle through Night lifecycle; NAV includes co-op equity, margin, and receivables once.

## Negative / guard path

Insufficient cash, expired positions, and buyer defaults fail safely with specific codes; reputation declines reduce terms without state corruption.

## Findings

Residual F21-01 remains (see [findings-and-fixes.md](findings-and-fixes.md)). No runtime/provider proof of a profitable hedged season is claimed; `README.md` frames the scripted driver as deterministic regression evidence, not an AI evaluation.
