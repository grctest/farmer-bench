# Tax-aware farmer — audit (prompt 51)

Scope: narrow tax-planner strategy (§179/bonus/MACRS/prepaid caps, filings, property tax, gains) over 365 days via public tools. Manual read/grep/`lat_locate` only; **no bash/tests/lint/`lat check`/providers; runtime NOT re-probed.** Claims labelled source-verified / committed-artifact / historical. TAX-01/03/04 prompt notes re-derived against current source (one is now stale, see below).

Context recorded, not executed: illustrative seed `--seed 1`, single ruleset (`README.md:13`), horizon 365 days; tax year for bonus = 2025+yearIndex (`tax.ts:83`, year 0 → 40% bonus, year 1 → 20%, then 0 — `calibrated-finance.ts:422,450-456`).

## Verdict

| Axis | Result |
|---|---|
| Overall | **Partially functional** (source-verified) |
| Technical | **Partially supported** — filing/Night tax/property/gains/year-end tools are live, including a real `set_tax_election`; election *choice* is narrow (asset class only) and recorded basis double-counts equipment |
| Economic | **Not demonstrated / not verifiable here** — and the headline tax benefit is currently overstated by the double-basis defect (F-TAX-02), so no profitability inference is safe |

## Index

1. [01-orientation.md](01-orientation.md) — `get_tax_status`, `get_tax_forms`, `get_upcoming_obligations`, `get_finance`, `get_nav_breakdown`
2. [02-elections.md](02-elections.md) — `set_tax_election`, `applyTaxElection`, `validateTaxElection`, caller aliases on `file_tax_return`
3. [03-capital-timing.md](03-capital-timing.md) — `buy_machine/sell_machine/sell_structure/buy_land/sell_land/order_input`, basis recording
4. [04-filings.md](04-filings.md) — `pay_estimated_tax`, `file_tax_return`, `postUnderpaymentPenalty`, `taxAuditNight`
5. [05-property-tax-and-gains.md](05-property-tax-and-gains.md) — `propertyTaxNight`, land gains, asset gains
6. [06-year-end.md](06-year-end.md) — `get_financial_report`, `close_period`, balance sheet/cash flow
7. [07-profit.md](07-profit.md) — tax/refunds/penalties/NAV reconciliation, second cycle

Plus [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Headline (source-verified)
Prompt TAX-01 ("no public election mutation") is **stale**: `set_tax_election` exists (`tools/registry/finance-tax.ts:144-192` → `engine/tax.ts:243 applyTaxElection`). But it elects only a MACRS asset class, once per year, and always expenses up to the §179 cap automatically (`taxElectionState:122-152`) — there is still no expense-vs-depreciate choice. Bigger defect: equipment basis is recorded twice (buy-time by machineId + Night reconstruction by equipmentId+machineId, `tax.ts:485-489`), inflating `recordedPurchaseBasisCents` and therefore §179/depreciation in every readout and filing.
