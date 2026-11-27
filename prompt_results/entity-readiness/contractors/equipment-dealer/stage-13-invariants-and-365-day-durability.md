# Stage 13 — Invariants, guard paths and 365-day durability

**Verdict: Partially functional.** Invariants hold on normal advice/quote/order/delivery/loan paths across ticks and the year boundary, but the guard path for a repeated financed purchase after a sale is a harness fault, not a safe rejection.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | All dealer tools registered with phase/domain correctness. |
| Reachable | Pass | Guard paths return specific codes without hidden state. |
| Executed | Pass (source-verified) | `runTick` runs canonical systems then `assertStateInvariants`. |
| Effective | Pass | Machine/loan/ledger state changes once per successful call. |
| Observable + recoverable | Partial | ED-01 returns `HARNESS_ERROR` rather than a recoverable domain code. |
| Settled + durable | Pass on normal paths | Ledger/loan reconciliation checked every tick. |
| Repeatable + economical | Fail on the ED-01 path; otherwise pass | No runtime 365-day dealer run was performed. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `get_advice`, `buy_machine`, `repair_machine`, auction tools, `calibrate_equipment` | `src/farmbench/tools/registry/info-advice.ts:44`; `src/farmbench/tools/registry/machinery.ts:180`; `machinery-auction.ts:24`; `machinery-logistics.ts:41` | source-verified |
| Registration / availability | Single canonical registry; uniqueness asserted; duplicate names throw at load | `src/farmbench/tools/registry.ts:380-441` | source-verified |
| Handler | Guard codes: `INSUFFICIENT_FUNDS`, `NO_OPERATOR`, `UNKNOWN_ID`, `DUPLICATE_MACHINE`, `INSUFFICIENT_CASH`, `LOAN_LIMIT_EXCEEDED`, `USED_UNAVAILABLE`, `NEEDS_RELIST`, `AUCTION_STATE` | `info-advice.ts:107-141`; `machinery.ts:321-424`; `machinery-auction.ts:128-173, 334-362` | source-verified |
| Engine mutation | Single posting per success; failure returns original state | `machinery.ts:409-483`; `src/farmbench/engine/effects.ts:104-139` | source-verified |
| Scheduler / Night caller | `runTick` → clock → systems (incl. machinery Night delivery notice, finance Night) → invariants | `src/farmbench/engine/tick.ts:26-43, 80-105`; `src/farmbench/engine/machinery-system.ts:313`; `src/farmbench/engine/finance-system.ts` | source-verified |
| Persisted state + invariants | Ledger balanced; cash match; term_loan match; machine ids unique; safe integers; optional dates valid | `src/farmbench/engine/state/invariants.ts:89, 696-710, 795-799, 896-905`; `src/farmbench/engine/state/invariants-foundation.ts:300-306` | source-verified |
| Observation / alert | `MACHINE_DELIVERED` once per machine at Night; status exposes available dates | `src/farmbench/engine/machinery-system.ts:843-860`; `machinery.ts:239-300` | source-verified |
| Ledger / NAV settlement | No second charge on delivery; NAV counts machine/loan once; accrued interest terminal-only | `src/farmbench/engine/scoring.ts:461-464, 501-505, 1065-1073` | source-verified |
| Year boundary | Lead-time and loan maturities use absolute-day arithmetic with `yearIndex*365+day` normalisation | `machinery.ts:367-376, 400-405, 425-429` | source-verified |
| Harness fault path | `issueTermLoan` throws `TypeError` on duplicate id → `HARNESS_ERROR`, recorded as harness fault | `src/farmbench/engine/finance.ts:388-390`; `src/farmbench/tools/tool-codes.ts:667-681`; `src/farmbench/runner/dispatcher.ts:1390-1406` | source-verified |

## Full trace

`runTick` advances the clock, runs the canonical 16-system order, and calls `assertStateInvariants(current)` (`tick.ts:95-105`), so normal dealer state (machine with `availableYearIndex/availableDay`, term loan, ledger postings) is checked every phase and across the year boundary. `assertFinance` validates every term loan (`invariants.ts:715-730`), `assertLedger` reconciles cash and term_loan to the ledger (`:696-710`), and `assertUnique` rejects duplicate machine ids among live machines (`:795-799`). Guard paths for late order (available ordinal beyond horizon → undeliverable), insufficient cash (`:418-424`), wrong phase (`isToolAvailableInPhase`, `registry-types.ts:118-126`) and unknown equipment fail safely by returning the original state.

The one non-safe guard is ED-01: `nextMachineId` derives from currently live machines (`machinery.ts:82-90`; `core/ids.ts:117-131`), while a term loan id `equipment-loan-<machineId>` survives a sale (`equipment-acquisition.ts:47-68`). A second financed purchase that recycles the id throws at `finance.ts:388-390`, classified `HARNESS_ERROR` (`tool-codes.ts:680`) and recorded by the dispatcher (`dispatcher.ts:1391-1405`) — an attempt-level harness fault rather than a recoverable domain rejection. No 365-day dealer run was executed, so terminal-state durability is source-reasoned only.
