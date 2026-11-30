# Stage 3 — Hold

A supplier hold placed by a returned payment blocks supplier credit and is cleared only by the documented paid-reinstatement action, with a specific enabling tool. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `record_payment_returned`, `clear_supplier_hold` in `finance-credit` tools |
| Reachable | Pass | returned payment creates `supplier_hold:<supplierId>` marker |
| Executed | Pass | `credit.ts:625` returns `available:false, reason:'SUPPLIER_HOLD'` |
| Effective | Pass | `finance-credit.ts:248-271` blocks supplier credit with enabling tool |
| Observable | Pass | hold status and `enablingTool: clear_supplier_hold` published |
| Settled/durable | Pass | hold marker persisted; reinstatement fee posted once |
| Repeatable | Pass | stale filing cannot reissue a cleared hold |

## Complete trace

- **Public tool / schema:** `record_payment_returned` (registry/finance-credit.ts:966) and `clear_supplier_hold` (:1043) with `reinstate:true`/`all:true` and `supplierId`.
- **Registration / predicate:** `finance-credit.ts` tool entries in `TOOL_REGISTRY`; supplier credit availability gate.
- **Handler:** `finance-credit.ts:990-1034` places the hold; `:1049-1175` requires paid reinstatement or an existing marker before clearing.
- **Engine mutation:** `credit.ts#SUPPLIER_HOLD_PREFIX:664`, `supplierHoldOnRecord:697`; `credit.ts:625` availability block.
- **Scheduler / Night:** no Night caller required; hold persists in `programsState.applications`.
- **Persisted state / invariants:** hold/reinstatement markers, ledger fee entries.
- **Observation / alert:** `supplierHold` and `enablingTool` in returned-payment/clear results.
- **Ledger / NAV:** reinstatement fee debited once; no NAV mint.
- **Source symbols:** `credit.ts#SUPPLIER_HOLD_PREFIX:664`, `#supplierHoldOnRecord:697`, `:625`; `registry/finance-credit.ts:990`, `:1049`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `inputMarketQuote`, `placeInputOrder`, `inputAvailability`, `getInputSupplierReputationScore`, `shockFrequencyMultiplier`. Historical stage analysis above is retained.
