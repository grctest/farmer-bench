# Stage 9 — Sell/cull/price: not applicable

**Verdict: Fully functional (no legitimate sale path).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `livestockSaleGate` has no guardian-specific price/grade branch | `src/farmbench/engine/livestock-sale-gate.ts:274` | source-verified |
| No guardian product → no sale price | `registry-livestock-sales.ts:104-129`, `animals.json:139` | source-verified |
| Disposal/transfer is the removal path | `src/farmbench/engine/predation.ts:519-551` (`chooseDisposalMethod`) | source-verified |
| `transportWelfare` applies only to a live transfer | `src/farmbench/engine/livestock-welfare.ts:320` | source-verified |

## Full trace

- **Public tool / exact schema.** Any direct sale attempt resolves to `UNKNOWN_ID`/unmapped product rather than cash; removal uses disposal tools with a real cost.
- **Handler / engine mutation.** No cash credit for a dog; disposal posts a fee.
- **Night caller.** None for sale.
- **State + invariants.** Dog removed from working count on death/disposal.
- **Observation / alert.** Specific unmapped-product rejection.
- **Ledger / NAV.** No receivable; disposal cost reduces cash.
- **Exact source symbols.** `livestockSaleGate` `livestock-sale-gate.ts:274`; `chooseDisposalMethod` `predation.ts:519`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- "Aging/injury/ineffectiveness leads to replacement priced at acquisition cost": replacement is a new `buy_livestock` purchase at 40000, not a resale credit. Pass.
- No Critical money-mint: no path pays cash for a dog.
