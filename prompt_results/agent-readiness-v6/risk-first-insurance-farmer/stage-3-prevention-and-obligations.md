# Stage 3 — Prevention and obligations

Stage verdict: **Fully functional by source**.

## Scope

`get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, lender/security tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, lender/security tools. | source-verified |
| Reachable | Finance/finance-filings/finance-tax tools, `get_upkeep` (finance.ts:660), labor PPE tools. | source-verified |
| Executed | Registered once each; filing windows and safe-integer amounts validated at the boundary. | source-verified |
| Effective | `complete_upkeep` changes realized risk/condition rather than only recording intent; `file_tax_return` derives position from state. | source-verified |
| Observable/recoverable | Payable wall and upcoming obligations are observable with named deadlines. | source-verified |
| Settled/durable | Upkeep, payroll, tax and rent post once to ledger/cash. | source-verified |
| Repeatable/economical | Complete upkeep and pay payroll on time; assert lower realized risk and a cleared payable. / Defer upkeep past the window or file tax early; assert a specific rejection with no phantom compliance. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, lender/security tools.
- **Registration and availability predicate:** Finance/finance-filings/finance-tax tools, `get_upkeep` (finance.ts:660), labor PPE tools.
- **Handler:** Registered once each; filing windows and safe-integer amounts validated at the boundary.
- **Engine mutation:** `complete_upkeep` changes realized risk/condition rather than only recording intent; `file_tax_return` derives position from state.
- **Scheduler / Night caller:** `leaseRentNight`, payroll and tax postings run inside `createFinanceSystem` (finance-system.ts:122-128).
- **Persisted state and invariants:** Obligations, prepayments and markers persist and are invariant-bounded.
- **Observation / alert:** Payable wall and upcoming obligations are observable with named deadlines.
- **Ledger / NAV / settlement:** Upkeep, payroll, tax and rent post once to ledger/cash.

Exact source symbols: src/farmbench/engine/finance-system.ts#createFinanceSystem; src/farmbench/engine/finance/obligations-night.ts#leaseRentNight; src/farmbench/tools/registry/finance.ts#financeToolEntries; src/farmbench/engine/tax.ts#stateDerivedTaxPosition.

## Positive path

Complete upkeep and pay payroll on time; assert lower realized risk and a cleared payable.

## Negative / guard path

Defer upkeep past the window or file tax early; assert a specific rejection with no phantom compliance.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
