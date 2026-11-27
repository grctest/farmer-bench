# Stage 7 — Profit (tax-aware farmer)

**Stage verdict: Not verifiable.** Filing, basis, depreciation and settlement mechanics are source-verified as live. Tax-timing economics are not measured by a counterfactual and were not runtime-probed.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Question | Evidence source | Evidence class | Result |
|---|---|---|---|
| Does purchase basis affect tax due? | `recordedPurchaseBasisCents` `tax.ts:67`; `taxElectionState` :105 | source-verified | Yes |
| Do penalties/property tax/gains post once? | `postUnderpaymentPenalty`, `propertyTaxNight`, `applyPendingAssetSaleGains` | source-verified | Yes |
| Is there a tax counterfactual? | `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1589`) contains no tax lane | source-verified | No |
| Can the agent choose an election? | `validateTaxElection` `tax.ts:153` echoes caller keys as ignored | source-verified | No (TAX-01) |
| Is seed 1 profitable? | committed reference checker | committed-artifact / historical | Seed 1 unprofitable generically |

## Complete trace

`computeNav` (`src/farmbench/engine/scoring.ts:757`) and `scoreFarmRun` reflect cash after tax, refunds, penalties, property tax and capital gains through the ledger. No careful-versus-naive filing control was run, and no published lane prices a tax election, so tax-timing margin cannot be asserted. The larger conceptual limit is TAX-01: with elections derived from recorded basis and no public mutation to choose expense-versus-depreciate treatment, the persona's timing edge reduces to the timing of purchases and the act of filing.

## Findings raised in this stage

- **TAX-05 (High, design):** missing tax counterfactual; see findings-and-fixes.md.
