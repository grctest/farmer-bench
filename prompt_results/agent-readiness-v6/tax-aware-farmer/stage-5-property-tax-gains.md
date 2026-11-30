# Stage 5 — Property tax and gains — tax-aware farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Evidence class |
|---|---|---|---|
| `propertyTaxNight`, `buy_land`/`sell_land`, `landSaleGainCents`/`postLandSaleGain`, `applyPendingAssetSaleGains` | `engine/finance/obligations-night.ts#propertyTaxNight`, `engine/tax.ts`, `engine/parcel-transfers.ts` | property tax accrual; land sale gain posting; machine/structure disposal gains with basis and once-per-year markers | source-verified |

## Complete trace

Parcel and equipment disposals are not assumed to have parity: land gains post through `landSaleGainCents`/`postLandSaleGain`, while machine/structure gains post through `applyPendingAssetSaleGains`. The prior TAX-04 gap is **FIXED**. No stage-5 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`. Historical stage analysis above is retained; no runtime probe was run.
