# Stage 3 — Prevention and obligations

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, lender/security tools; preventive spending and filings change realized risk/penalties.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | upkeep/payroll/tax/labor/PPE tools registered once. | source-verified |
| Reachable | Cash and obligation prerequisites. | source-verified |
| Executed | `payCost`/filing handlers mutate ledger and state. | source-verified |
| Effective | Preventive spending and filings change penalties and risk. | source-verified |
| Observable/recoverable | Upkeep due dates and penalty notices with enabling tools. | source-verified |
| Settled/durable | Payroll/tax post once; deferred upkeep accrues penalty. | source-verified |
| Repeatable/economical | Duplicate filing rejected; obligations persist across ticks. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, lender/security tools.
- **Registration and availability predicate:** Finance/labor domains; cash/obligation state.
- **Handler:** Handlers pay costs, file documents and record upkeep.
- **Engine mutation:** Realized risk and penalty state updated.
- **Scheduler / Night caller:** `leaseRentNight`, `insuranceBillingNight`, finance Night sweeps.
- **Persisted state and invariants:** `assertStateInvariants` holds.
- **Observation / alert:** Due/penalty notices with enabling tools.
- **Ledger / NAV / settlement:** Payroll/tax/upkeep post once.

Exact source symbols: src/farmbench/engine/finance/obligations-night.ts#leaseRentNight; src/farmbench/engine/finance-system.ts#createFinanceSystem; src/farmbench/tools/registry/finance.ts#financeToolEntries.

## Positive path

Complete upkeep and file tax/labor on time; assert reduced penalty and single posting.

## Negative / guard path

Defer upkeep past deadline; assert accrued penalty with no unearned benefit.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
