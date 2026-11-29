# Stage 8 — Products and grading: none by design (guardian dog, rerun3)

Verified current: no saleable product/grade/processor lot/receivable can be minted from a dog; the 40000¢/head never appears as sale value. This is the decisive identity check and it passes. Verdict: fully functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| No products | `animals.json#guardian_dog.products=[]` | source-verified | pass |
| Sale gate | `livestock-sale-gate.ts#livestockSaleGate` (no guardian product path) | source-verified | pass |
| Processor acceptance | `livestock-processing.ts#processorDeliveryAcceptance` (no dog lot) | source-verified | pass |
| Transport welfare | `livestock-welfare.ts#transportWelfare` (only live transfers) | source-verified | pass |

## Full trace

- **Tool/action:** no product action for `guardian_dog`; attempted sale is rejected specifically.
- **Handler:** no inventory lot minted; no cash posting.
- **Ledger/NAV:** only acquisition capital; no receivable.

## Findings / now-fixed

- No finding. No money-mint path exists at source.
