# Stage 02 — Purchase and inventory (P2O5/K2O)

**Intent.** Purchase debits cash once, adds integer units, enforces lead time, rejected purchase posts nothing.

| Gate | Current source | Result |
|---|---|---|
| Tool | `order_input` (`tools/registry/inputs.ts` 140) -> `placeInputOrder` (`input-market.ts`) | Pass |
| Handler | state-derived price; ledger at order/delivery (362, 856, 1004); inventory lot at delivery (1027-1030) | Pass |
| Idempotency | duplicate delivery-lot guard (999-1004) | Pass |
| Schema | fallback `order_input` over-advertises generic keys | F-I4 |

**Evidence matrix:** purchase [source-verified Pass]; ledger [source-verified Pass]; lot idempotency [source-verified Pass]; schema drift [source-verified F-I4].

**Findings:** F-I4 (Low). **Regression:** + order -> one debit, delivery -> one lot; - duplicate delivery -> no double posting.
