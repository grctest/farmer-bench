# Stage 2 - Elections

Compare `get_tax_forms` what-if inputs with `taxElectionState` and `CALIBRATED_TAX`; test
`file_tax_return` with `expensingLimitCents`, `assetCostCents` and deduction aliases; determine
whether any public mutation lets the agent choose asset class or expense-vs-depreciate.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `set_tax_election` (`src/farmbench/tools/registry/finance-tax.ts:144`), `file_tax_return` (`:196`), `get_tax_forms` (`finance-filings.ts:82`). |
| Reachable | Pass | `set_tax_election` phase `M/A/E`; needs recorded purchase basis (`tax.ts:271-273`). |
| Executed | Pass | `applyTaxElection` called (`finance-tax.ts:153`); one election per crop year (`tax.ts:274-282`). |
| Effective | Partial | Asset class is selectable and persisted as `tax_election:<year>:<class>` (`tax.ts:274, 300-314`); caller `expensingLimitCents`/`assetCostCents` are validated then echoed as `ignoredArgs` (`tax.ts:202-205, 253-260`). |
| Observable | Pass | Rejections `NO_BASIS`, `INVALID_ASSET_CLASS`, `ALREADY_ELECTED`, `UNSUPPORTED_ELECTION` with `violations`/`ignoredArgs` (`finance-tax.ts:168-190`). |
| Settled | Pass | Marker persisted on `programsState.applications`. |
| Repeatable | Pass | Once-per-year guard. |

## Trace

- Tool/schema: `set_tax_election assetClass`, `expensingLimitCents`, `assetCostCents`;
  `file_tax_return expensingLimitCents`, `assetCostCents`, `deductionsCents|deductions`.
- Handler: `applyTaxElection` (`tax.ts:243`), `validateTaxElection` (`tax.ts:171`).
- Engine mutation: `programsState.applications` election marker.
- Scheduler/Night caller: `taxElectionState` consumed by `taxAuditNight` and depreciation.
- Persisted state/invariants: applications list.
- Observation/alert: election readout in `get_tax_forms`.
- Ledger/NAV: none for election itself.
- Source symbols: `CALIBRATED_TAX` `src/farmbench/engine/calibrated-finance.ts`,
  `section179DeductionCents` `src/farmbench/engine/calibrated-finance.ts`,
  `bonusDepreciationPct` `src/farmbench/engine/calibrated-finance.ts`,
  `macrsLifeYears` `src/farmbench/engine/calibrated-finance.ts`,
  `prepaidInputCapCents` `src/farmbench/engine/calibrated-finance.ts`,
  `recordedPurchaseBasisCents` `src/farmbench/engine/tax.ts:70`.
- Evidence class: source-verified.

## Findings

- **TX-51-D (Low)** - the prompt's "no public election mutation" note is stale; a mutation exists,
  but expense-vs-depreciate is still not caller-selectable.
