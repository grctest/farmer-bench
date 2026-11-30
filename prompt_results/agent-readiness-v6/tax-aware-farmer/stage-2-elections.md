# Stage 2 — Elections — tax-aware farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Caller-trust boundary | Evidence class |
|---|---|---|---|---|
| `get_tax_forms` what-if inputs, `file_tax_return` (`expensingLimitCents`, `assetCostCents`, deduction aliases) | `tools/registry/finance-tax.ts:136`, `finance-filings.ts` | `engine/tax.ts#validateTaxElection:153-208` returns `election` derived from `#taxElectionState:104`/`#recordedPurchaseBasisCents` | all caller election keys pushed to `ignoredArgs` at `:164,185-189` | source-verified |

## Complete trace

`CALIBRATED_TAX` bounds and validation are live, but no public mutation lets the agent select an asset class or expense-versus-depreciate treatment; every what-if key is ignored. This is TAX-01 and must not be invented away.

## Findings touching this stage

- **TAX-01 (High) — no public election mutation; election derived from recorded basis.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — TAX-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`. Historical stage analysis above is retained; no runtime probe was run.
