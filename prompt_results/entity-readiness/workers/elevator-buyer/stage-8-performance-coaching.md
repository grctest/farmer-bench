# Stage 8 — Performance, coaching and autonomy

**Verdict: Mostly functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_elevator_matrix` receiver capacities | `src/farmbench/tools/registry/logistics.ts:181` | source-verified |
| `get_negotiation_status` | `src/farmbench/tools/registry/advanced-systems.ts:137-162` | source-verified |
| Recovery tools | `src/farmbench/tools/registry/logistics.ts; tools/registry-work-order-activation.ts` | source-verified |

## Complete trace

- Agent sees standing band, slot capacity/hours, receiving matrix and next enabling action.
- Buyer autonomy: accept/dock/refuse through state-derived gates plus hidden seeded reservation price in negotiation.
- A rejected lot does not silently become cash; recovery is drying, regrading or rerouting.

## §3 specific checks

- Conforming deliveries raise `COUNTERPARTY.elevator` via `recordBuyerSale`.
- No runtime claim about actual agent success.

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
