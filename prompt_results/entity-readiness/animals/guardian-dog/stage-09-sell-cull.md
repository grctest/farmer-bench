# Stage 9 — When to sell, cull and price by grade (N/A)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No money-mint path.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Sale attempt rejected with specific, non-destructive code | `registry-livestock-sales.ts:1403`, `livestock-sale-gate.ts:274` | source-verified |
| Removal is disposal/transfer, not a graded sale | `engine/care.ts` disposal, `livestock-sale-gate.ts:274` | source-verified |
| Replacement priced at 40000¢/head acquisition cost | `registry-livestock-sales.ts` ledger path | source-verified |
| `transportWelfare` applies only if a live transfer occurs | `livestock-welfare.ts` | source-verified |

## Full trace

- **Public tool/schema:** no `sell_product` grade for dog; buy/dispose/transfer actions only.
- **Registration/availability:** no graded sale path; sale attempt refused.
- **Handler:** sale gate refuses dog; disposal carries a cost, no cash.
- **Engine mutation:** removal reduces working count; no receivable.
- **Scheduler/Night:** Night disposal cost post (`tick.ts:80`, `ledger.ts`).
- **Persisted state/invariants:** no dog lot/receivable; `state/invariants.ts:104`.
- **Observation/alert:** none specific.
- **Ledger/NAV:** no cash from dog removal; replacement debits capital.
- **Exact symbols:** `livestockSaleGate` `livestock-sale-gate.ts:274`; `buyLivestock` `registry-livestock-sales.ts:1403`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

No legitimate sale price (pass). Sale attempt specific/non-destructive (pass at source). No path pays cash for a dog (pass — a Critical money-mint defect would be required otherwise).
