# Input supplier stages 1-2: identity/catalog and discovery/interaction

## Stage 1 - Identity and catalog

| Item | Evidence | Class |
| --- | --- | --- |
| `COUNTERPARTY.inputSupplier = 'input_supplier'` | `src/farmbench/engine/reputation.ts:41` | source-verified |
| Per-supplier key `input_supplier:<id>` | `src/farmbench/engine/reputation.ts:347` | source-verified |
| Pre-seeded at opening | `src/farmbench/engine/scenario.ts:806` | source-verified |
| Single writer `recordInputSupplierStanding` | `src/farmbench/engine/reputation.ts:371` | source-verified |
| Read authority `getInputSupplierReputationScore` | `src/farmbench/engine/reputation.ts:353` | source-verified |
| Negotiation classifies it as `supplier` | `src/farmbench/engine/negotiation.ts:50` | source-verified |

No supplier row exists in `neighbours.json`/`landlords.json`; the identity is the reputation key, which the prompt explicitly allows. Verdict: **fully functional**.

## Stage 2 - Discovery and interaction

| Item | Evidence | Class |
| --- | --- | --- |
| Discovery tool `get_reputation` | `src/farmbench/tools/registry/community.ts:406` | source-verified |
| Interaction `order_input` -> `placeInputOrder` | `src/farmbench/engine/input-market.ts:595` | source-verified |
| Settlement marker `input_supplier_settled:<orderId>` | `src/farmbench/engine/input-supplier-standing.ts:13` | source-verified |
| Cancellation path `cancelInputOrder` | `src/farmbench/engine/input-market.ts:395` | source-verified |
| Delivery `deliverDueInputOrders` | `src/farmbench/engine/input-market.ts:1048` | source-verified |

The agent can discover the supplier via `get_reputation` and interact by ordering inputs. Verdict: **fully functional**.
