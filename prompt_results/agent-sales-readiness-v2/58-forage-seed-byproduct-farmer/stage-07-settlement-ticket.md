# Stage 7 - Settlement ticket

Trace cash/receivable posting for hay and confirm no phantom seed/byproduct revenue.

## Gate verdict

**Fully functional for hay; no phantom seed/byproduct revenue.**

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Hay settlement | `sellSpotLot` -> cash account | `src/farmbench/tools/registry/markets.ts:800-810` | source-verified |
| Revenue readout | `sold.revenueCents` returned | `markets.ts:819` | source-verified |
| Seed revenue | none; gate refuses | `src/farmbench/engine/diversified-enterprises.ts:310-317` | source-verified |
| Byproduct revenue | none; no branch | `src/farmbench/tools/livestock/registry-livestock-sales.ts:448-463` | source-verified |
| Refusal | payable 0 | `markets.ts:756-771` | source-verified |

## What works

- Hay cash is posted once through the ledger and the lot is reduced.
- Seed and byproduct attempts cannot post revenue.

## What is broken

- Nothing phantom found. The only gap is the absence of a byproduct outlet (F58-02).

## Fix

None required for correctness; see F58-02 for the missing outlet.
