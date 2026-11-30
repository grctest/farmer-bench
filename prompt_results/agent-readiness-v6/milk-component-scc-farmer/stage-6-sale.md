# Stage 6 — Sale (milk-quality farmer)

**Stage verdict: Partially functional.** Collection mints a raw lot and sale settles cash, but withdrawal/SCC/temperature parity is broken at sale (MC-01) and caller `tankTempC` handling differs between paths.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Collect product=milk, unit=kg conversion, raw-lot minting | `manageLivestock` `registry-livestock.ts:161`, collect branch `:1334-1405` | source-verified | pass |
| `sell_product product=milk` settlement | `sellLivestockProduct:357` (`registry-livestock-sales.ts`) | source-verified | pass |
| Withdrawal/SCC parity | `checkLivestockSaleAllowed` (`livestock-health.ts:92`), `livestockSaleGate` (`livestock-sale-gate.ts`) | source-verified | pass |
| Temperature parity | collection raw `:1343-1353` vs sale clamped `:774` | source-verified | MC-01 (High) |
| No double pricing; unique lots; safe-integer milk | `postLedgerEntry:141`, `assertStateInvariants:115` | source-verified | pass |

## Complete trace

- **Public tools / exact schema:** `manage_livestock action=collect product=milk unit=kg`, `sell_product product=milk`.
- **Registration / availability predicate:** `livestockToolEntries:81`; `sellLivestockProduct:357`; `availableToolsForState:715`.
- **Handler:** collect reads `tankTempC` via `numberArg` (`:1340-1342`); sale computes weighted `milkTankTempC` (`:737-742`) then clamps (`:774`).
- **Engine mutation → settlement:** `milkAndBlock:461`, `milkSettlementValueCents:674`, `postLedgerEntry:141`.
- **Scheduler / Night caller:** Night accrual/spoilage.
- **Persisted state / invariants:** lot ids, quantities, withdrawals; `assertLivestock`.
- **Observation / alert:** block reasons named.
- **Ledger / NAV:** one posting per sale; NAV via `scoreFarmRun:968`.
- **Repeatability:** repeat collect/sale.

**MC-01 (High, sale half):** remove the clamp so `milkAndBlock` sees the real aggregated tank temperature; keep one dump computation. Positive/negative regressions as in stage 5.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) MC-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
