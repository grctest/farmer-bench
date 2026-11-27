# Stage 9 — Operating cost and labour

Verdict: **Not functional**. Energy and handling-labour posting for a cooler does not exist; generic utilities and payroll paths have no flower-cooler call site.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No energy/labour argument for a cooler |
| Reachable | Fail | No cooler state to charge |
| Executed | Fail | No nightly or per-action posting |
| Effective | Fail | No net-margin effect |
| Observable and recoverable | Fail | No operating-cost readout |
| Settled and durable | Fail | No ledger entry |
| Repeatable and economical | Fail | No cost stack to reconcile |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Ledger is single authority | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | Balanced postings; no cooler energy row | source-verified |
| Utility energy posting is live for other seams | `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` | Charges mode-scaled energy to utilities generically | source-verified |
| Labour cost is live | `src/farmbench/engine/labor.ts#settleWorkerPay:169`, `#ownerLaborCostCents:414` | Wages posted for booked hours; no cool-action hours | source-verified |
| Scoring reads ledger | `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | Whole-farm margin; no cooler cost bucket | source-verified |
| Design intent requires operating cost | `lat.md/enterprise-economics.md:5`, `lat.md/finance.md:9` | Costs settle nightly generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No cooler energy/labour action.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No cool handler charges energy or handling hours.
4. **Engine mutation.** No utility debit.
5. **Scheduler / Night caller.** No cooler Night pass.
6. **Persisted state + invariants.** No cost stamp.
7. **Observation / alert.** No cost disclosure.
8. **Ledger / NAV settlement.** `postLedgerEntry:141` untouched.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCOOL-09 (Medium). Fix: post `energyCentsPerNight` and handling labour from persisted load and published rates through `postLedgerEntry:141` in the cool/Night path, with a stamp preventing a second charge per night. See `findings-and-fixes.md`.
