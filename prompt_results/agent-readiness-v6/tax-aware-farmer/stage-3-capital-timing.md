# Stage 3 — Capital timing — tax-aware farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Rejection path | Evidence class |
|---|---|---|---|---|
| `buy_machine`, `sell_machine`, `sell_structure`, `buy_land`, `sell_land`, `order_input` | `tools/registry/machinery.ts`, `structures.ts`, `leases.ts`, `inputs.ts` | `equipment-acquisition.ts#recordPurchaseBasis`, `engine/tax.ts#recordedPurchaseBasisCents`, `engine/financial-lifecycle.ts#postTaxDepreciationNight` | rejected purchase leaves no basis or ledger residue | source-verified |

## Complete trace

Asset identity, cost and tax basis persist once; prepaid-expense accounting and depreciation are state-derived and balanced through the ledger. No stage-3 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`. Historical stage analysis above is retained; no runtime probe was run.
