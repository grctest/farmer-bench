# Stage 12 — Economics, profit, invariants and repeatability

**Stage verdict: Not verifiable beyond source.** A source-only reconciliation shows real wage, ramp, fatigue and soil-test cost mechanics with persisted state and invariants; no fixed-seed 365-day run was performed, so terminal-state reachability and entity profitability are **not runtime-probed**.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | N/A | Shared tools (source-verified) |
| Reachable | N/A | Shared tools (source-verified) |
| Executed | NOT PROBED | No dispatcher run authorized |
| Effective | PARTIAL | Costs real in source; season totals unprobed (source-verified/not-probed) |
| Observable | PASS | Read tools expose costs (source-verified) |
| Settled | PARTIAL | Cash settles at `pay_payroll`; NAV via `scoreFarmRun` (committed-artifact) |
| Repeatable | NOT PROBED | No second-season runtime evidence |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `postLedgerEntry` at `ledger.ts:141` | `src/farmbench/engine/ledger.ts:141` | source-verified |
| `scoreFarmRun` at `scoring.ts:968` | `src/farmbench/engine/scoring.ts:968` | source-verified |
| `runTick` at `tick.ts:80` | `src/farmbench/engine/tick.ts:80` | source-verified |
| `assertStateInvariants` hub | `src/farmbench/engine/state/invariants.ts` | source-verified |
| Night domain passes order | `src/farmbench/engine/labor-system.ts:678-710` | source-verified |

## Full trace

- **Public tool + schema.** Not applicable to reconciliation. _[source-verified]_
- **Handler.** Not applicable. _[source-verified]_
- **Engine mutation.** Hire, training, exam, payroll and comp claims post ledger entries. _[source-verified]_
- **Scheduler / Night.** `runNightDomainPasses` runs in canonical order including compliance and performance. _[source-verified]_
- **Persisted state.** Worker/hire stamps, task history, soil-test records and ledger persist across ticks. _[source-verified]_
- **Observation.** `buildObservation` reflects settled state. _[source-verified]_
- **Ledger / NAV.** NAV from `scoreFarmRun`; cash from `postLedgerEntry`. _[committed-artifact]_
- **Exact symbols.** `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `runNightDomainPasses`. _[source-verified]_
- **Evidence class.** Source-derived arithmetic only; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. No seed, ruleset, opening scenario or horizon was used because no runtime evidence was used. _[source-verified]_

## Consequence

Technical support is partial (all mechanics present in source, runtime unprobed); economic viability of the field worker is **not established** by this audit. See FW-05 and FW-07.
