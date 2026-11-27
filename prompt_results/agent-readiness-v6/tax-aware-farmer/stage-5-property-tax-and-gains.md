# Stage 5 — Property tax and gains (tax-aware)

**Stage verdict:** Partially functional.

**Scope:** `propertyTaxNight`, `buy_land`/`sell_land`, `landSaleGainCents`, `postLandSaleGain`; whether `sell_machine`/`sell_structure` creates any tax-basis or capital-gain treatment.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/structures.ts#structuresToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Sale price keys ignored in favor of engine quotes. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Validates before mutation. |
| Handler | `src/farmbench/tools/registry/finance-tax.ts` (47–51), `src/farmbench/tools/registry/leases.ts` (427–500), `src/farmbench/tools/registry/machinery.ts` (608+) | source-verified | Land gain posted; machine sale posts cash/resale. |
| Engine mutation | `src/farmbench/engine/tax.ts#landSaleGainCents`, `#postLandSaleGain`, `#CAPITAL_GAINS_ACCOUNT_ID` (584), `src/farmbench/engine/property-tax.ts#applyPropertyTax` | source-verified | Gains account exists. |
| Scheduler / Night caller | `src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight` | source-verified | Property tax swept Nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Parcel basis bounded. |
| Observation | `src/farmbench/tools/registry/compliance.ts` (`get_mmp_status`), `get_finance` | source-verified | Obligations visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts` (85 `capital_gains`), `src/farmbench/season/attempt.ts` (176) | source-verified | `capital_gains` account used. |

## Positive path

`landSaleGainCents`/`postLandSaleGain` are called from `finance-tax.ts:47–51` and post to the `capital_gains` account (`ledger.ts:85`); `propertyTaxNight` sweeps property tax from the calibrated assessment; caller sale-price/basis arguments are ignored.

## Negative / guard path

`sell_machine`/`sell_structure` compute disposal gain against a stable carrying/resale basis (`engine/machinery.ts`) but do not post a `capital_gains` entry or persist acquisition basis for tax, so parcel and equipment disposals lack parity.

## Findings

- TAX-04 (Medium): machinery/structure disposals have no capital-gain treatment — [findings-and-fixes.md](findings-and-fixes.md).
