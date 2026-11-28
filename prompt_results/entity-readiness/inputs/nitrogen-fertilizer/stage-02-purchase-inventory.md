# Stage 02 — Purchase and inventory (nitrogen fertilizer)

**Intent.** Purchase debits cash once, adds integer units, enforces lead time, and rejected purchase posts nothing.

| Gate | Current source | Result |
|---|---|---|
| Tool | `order_input` (`tools/registry/inputs.ts` 140), calls `placeInputOrder` (`input-market.ts`) | Pass |
| Handler | state-derived price from catalog; ledger debit at order and delivery (`input-market.ts` 362, 856, 1004); inventory lot minted at delivery (1027-1030) | Pass |
| Idempotency | delivery lot duplicate guard (999-1004); prepaid lag for undelivered orders | Pass |
| Schema | fallback `order_input` over-advertises generic properties; caller price ignored | F-I4 |

**Evidence matrix:** placeInputOrder [source-verified Pass]; ledger postings [source-verified Pass]; lot idempotency [source-verified Pass]; schema drift [source-verified F-I4].

**Findings:** F-I4 (Low). **Regression:** + order -> one cash debit, delivery -> one inventory lot; - duplicate delivery/no cash -> no double posting.
