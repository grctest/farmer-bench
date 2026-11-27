# Stage 3 — Capital timing (tax-aware farmer)

**Stage verdict: Fully functional (technical).** Capital purchases record acquisition basis once through a single engine helper; rejected purchases leave no basis or ledger residue; depreciation is applied by a live Night pass. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `buy_machine` | machine spec, cost | `machineryToolEntries` `src/farmbench/tools/registry/machinery.ts:690`; call at :1302 | `buyMachine` `src/farmbench/engine/equipment-acquisition.ts:53` → `recordPurchaseBasis` :65 | cash debit + ledger | `INSUFFICIENT_CASH` | source-verified |
| `sell_machine`, `sell_structure`, `buy_land`, `sell_land`, `order_input` | actions | `machinery`, `structures`, `leases`, `inputs` registries | land basis via `leases.ts:642`; prepaid inputs via `prepaidInputCapCents` | Night sweeps | refusal codes | source-verified |
| `postTaxDepreciationNight` | engine helper | `src/farmbench/engine/financial-lifecycle.ts:393` | `depreciationExpenseCents` / `depreciationScheduleCents` | Night | — | source-verified |

## Complete trace

`recordPurchaseBasis` (`tax.ts:48`) rejects non-safe-integer or non-positive costs and is idempotent for an unchanged basis, so duplicate calls cannot double-count basis. `buyMachine` checks cash before appending the machine and recording basis, with `cashAlreadyPosted` support so the handler does not double-debit. `applyPendingAssetSaleGains` and `postTaxDepreciationNight` are invoked in the Night composer at `financial-lifecycle.ts:393-394`, so basis has both an accumulation and a settlement consumer. The dated "no production caller" claim is stale (TAX-01 residual closed).

## Findings raised in this stage

- None.
