# Stage 2 - Elections (set_tax_election, what-if inputs, file_tax_return)

Verdict: **Partially functional** - the agent cannot choose the economic treatment. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `set_tax_election` is public via `src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries`; `get_tax_forms` accepts what-if values; `file_tax_return` accepts `expensingLimitCents`, `assetCostCents`, `deductionsCents`. |
| Reachable | pass | `set_tax_election` records one asset-class election per crop year (`TAX_ELECTION_PREFIX` marker, `applyTaxElection`, `recordedTaxElectionAssetClass`). |
| Executed | pass | `validateTaxElection` checks caller values against recorded purchase basis. |
| Effective | **partial** | The actual deduction is derived from recorded basis (`recordedPurchaseBasisCents`, `expensingDeductionCents`, `depreciationExpenseCents`); caller `expensingLimitCents`/`assetCostCents` are validated and then returned in `ignoredArgs` (`finance-tax.ts:371`, `finance-filings.ts:184-185`). There is no public mutation that chooses expense-vs-depreciate or an asset cost. |
| Observable / recoverable | pass | `ignoredArgs` discloses that the caller values were not used; `set_tax_election` reports the marker prefix and current election. |
| Settled / durable | pass | Election markers persist per year; filing posts once per crop year with `TAX_FILED_PREFIX` and capital-gains markers. |
| Repeatable / economical | pass | Each year reopens the election. |

## Trace

- Tools: `set_tax_election`, `get_tax_forms`, `file_tax_return`.
- Registration: `financeTaxToolEntries`, `financeFilingsToolEntries`.
- Engine: `applyTaxElection`, `validateTaxElection`, `recordedTaxElectionAssetClass`, `recordedPurchaseBasisCents`, `expensingDeductionCents`, `depreciationExpenseCents`, `stateDerivedTaxPosition`.
- Night caller: depreciation Night (stage 3).
- Persisted state: ledger memo markers (`tax_election:<year>:<class>`, `tax_filed:<year>`).
- Observation/alert: forms readout.
- Ledger/NAV: tax payment/prepayment postings.
- Exact symbols as above.

## Notes

TAX-01 remainder in findings-and-fixes.md (High): the caller inputs are what-if only.
