# Stage 2 — Elections (tax-aware farmer)

**Stage verdict: Partially functional.** Calibrated §179, bonus and MACRS helpers are live and feed real filing math, but no public mutation lets the agent select an asset class or expense-versus-depreciate treatment; caller keys are validated then ignored. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_tax_forms` what-if | `assetCostCents`, `expensingLimitCents`, `rateBps` | `finance-filings.ts:82+` | none — validation readout | — | ignoredArgs | source-verified |
| `file_tax_return` | `expensingLimitCents`, `assetCostCents`, `deductionsCents`/`deductions` | `financeTaxToolEntries` `src/farmbench/tools/registry/finance-tax.ts:136` | `validateTaxElection` rejects above-cap values but echoes all election keys as ignored; `stateDerivedTaxPosition` supplies the actual position | stamps `taxLastFiled`, posts net/refund | specific violations `EXPENSING_ABOVE_CAP`, `BASIS_NOT_RECORDED`, `UNSUPPORTED_DEDUCTIONS` | source-verified |
| calibrated helpers | engine | `src/farmbench/engine/calibrated-finance.ts:400,421,431,440,447` | `section179DeductionCents`, `bonusDepreciationPct`, `macrsLifeYears`, `prepaidInputCapCents` | consumed via `taxElectionState` `tax.ts:105` | — | source-verified |

## Complete trace

`validateTaxElection` (`tax.ts:153-208`) computes `taxElectionState(state, input.assetClass ?? 'machinery')`, then pushes every caller election key into `ignoredArgs`; it only produces violations when a caller asks for more than recorded basis or the published §179 cap. The handler then uses `stateDerivedTaxPosition`, so the actual election is a function of recorded basis, not agent choice. This is an honest trust boundary (no caller can mint deductions) but it also means the persona's advertised "elections" edge has no public mutation (TAX-01).

## Findings raised in this stage

- **TAX-01 (High):** no public election mutation; the capability is validation-only.
