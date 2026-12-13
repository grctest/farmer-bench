# Tax-aware farmer (tax planner) - agent-readiness v6 re-audit

Persona: an agent whose edge is tax elections - §179 expensing, bonus depreciation, MACRS schedules and prepaid-expense caps - managed without tripping underpayment penalties.

Fixed setup for every claim: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm" (`buildStartingState`), horizon 365 days. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified**, **committed-artifact** or **historical**, as labeled.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** The tax loop is registered and state-derived: purchase basis is recorded from ledger memos, an election marker can now be set through `set_tax_election`, the return is filed only in the day-300+ window and once per crop year, prepayments apply or refund, unsupported deductions are assessed, property tax accrues and pays two installments, and machine/structure/land disposal gains are classified at Night. But the deduction math is unsound: the same cumulative purchase basis is expensed and depreciated every year (and each machine purchase is recorded twice), the prepaid-input *cap* is deducted as if it were an expense, and closing the period before filing erases the income the return measures. A tax planner can therefore drive tax due to near zero without any election skill.
- **Economic result: Not established.** No 365-day run was executed. The rate is a provisional 20%, so tax savings are economically meaningful, but the season-level result was not measured.

## Index

| Document | Scope |
| --- | --- |
| [01-orientation.md](./01-orientation.md) | Stage 1: tax orientation reads |
| [02-elections.md](./02-elections.md) | Stage 2: elections and what-if |
| [03-capital-timing.md](./03-capital-timing.md) | Stage 3: capital purchases and basis |
| [04-filings.md](./04-filings.md) | Stage 4: estimated payments and the return |
| [05-property-tax-gains.md](./05-property-tax-gains.md) | Stage 5: property tax and capital gains |
| [06-year-end.md](./06-year-end.md) | Stage 6: period close and statements |
| [07-profit.md](./07-profit.md) | Stage 7: profit and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Source map, evidence classes, limitations |

Finding counts (this re-audit): **Critical 0, High 3, Medium 1, Low 2**.

## Prior-audit state

TAX-01 (no public election mutation) is **resolved in part**: `set_tax_election` is registered (`finance-tax.ts:103-154`) and records one asset-class election per crop year through `applyTaxElection` (`tax.ts:262-334`). What remains, as the prompt requires verifying rather than assuming, is that the agent still cannot choose expense-versus-depreciate or an asset cost - those are derived from recorded basis and the calibrated table (`validateTaxElection` echoes caller `expensingLimitCents`/`assetCostCents` as `ignoredArgs`, `tax.ts:190-246`).
TAX-03 (statement tools registered) and TAX-04 (asset sale gains posted) are confirmed in current source (`finance-tax.ts:377-499`; `tax.ts:1309-1406`).
