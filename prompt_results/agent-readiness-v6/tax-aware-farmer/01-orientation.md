# Stage 1 - Orientation

Persona reads its state-derived tax position before deciding. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Tool | Source entry | Domain | Phase |
| --- | --- | --- | --- |
| `get_tax_status` | `src/farmbench/tools/registry/observe.ts:1764-1782` | `observe` | `*` |
| `get_tax_forms` | `src/farmbench/tools/registry/finance-filings.ts:79-...` | `finance` | `*` |
| `get_upcoming_obligations` | `src/farmbench/tools/registry/finance.ts:1010-...` | `finance` | `*` |
| `get_finance` / `get_nav_breakdown` | `src/farmbench/tools/registry/finance.ts` / `observe.ts` | `finance`/`observe` | `*` |
| Position | `src/farmbench/engine/tax.ts#stateDerivedTaxPosition` (`337-357`), `#taxElectionState` (`141-171`) | - | - |
| Election inputs | `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_TAX` (`429-443`) | - | - |

All are provider-visible, non-placeholder `*`-phase entries (`registry.ts:787,986`) with no state prerequisite.

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | one entry each, read-only `*` | pass | entries above | source-verified |
| Reachable | available in every phase and state | pass | `availableToolsForState` (`registry.ts:955-979`) | source-verified |
| Executed | `get_tax_status` returns `stateDerivedTaxPosition` (rate override allowed as a what-if) | pass | `observe.ts:1772-1780` | source-verified |
| Executed | `get_tax_forms` returns form, schedule, election, validation, filing state, quarterly status | pass | `finance-filings.ts:116-201` | source-verified |
| Effective | measured income, basis, §179/bonus/MACRS outputs, prepayments, property tax, filing state read from state | pass | `tax.ts:96-171,337-357` | source-verified |
| Effective | readouts and alerts use the same position | partial - the prepaid figure reads a different account than the settlement (TAX-08); the quarterly suggestion after filing ignores deductions (TAX-10) | `tax.ts:345-355`; `finance-tax.ts:240-243`; `finance-filings.ts:155-165` | source-verified |
| Observable | depreciation schedule, liability previews, filed/extension state | pass | `finance-filings.ts:133-192` | source-verified |
| Durable | reads only | pass | - | source-verified |

## Trace

1. `get_tax_status` reads an optional `rateBps` (default 2000) and returns `stateDerivedTaxPosition(state, rateBps)`.
2. `stateDerivedTaxPosition` calls `taxElectionState` (basis, §179 limit, MACRS life, bonus, depreciation, prepaid cap, ag assessment, qualified-farmer flag), measures income with `measuredTaxIncomeCents` (ordinary ledger income plus untaxed capital gains), reads `prepaid_expenses` for the prepaid display, and returns `taxFormReadout` (income, deductions, depreciation, expensing, taxable income, tax due, prepaid, balance/refund).
3. `get_tax_forms` additionally validates caller `assetClass`/`expensingLimitCents`/`assetCostCents` against recorded basis, builds the straight-line schedule from the remaining basis, and reports the filed/extension flags and quarterly estimate.
4. `get_upcoming_obligations` lists known payables (property tax, co-op calls, loans) from persisted state.
5. No ledger or state write.

## Notes

- `qualifiedFarmer` is computed as `isQualifiedFarmer(income, income)` - always true when income > 0 - and is only a readout field.
- The prepaid display is `min(prepaid_expenses, income)` while actual estimated payments sit in `prepaid_taxes` and `finance.taxPrepaidCents` (TAX-08).
