# Stage 4 - Nightly life and deadlines

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Night caller | `settleDueForwardContracts` from the market Night | `engine/market-system.ts:435`; `marketing-contracts.ts:812` |
| Delivery due | open contract, matching slot, delivery date reached | `marketing-contracts.ts:1063-1070` |
| Deferred payment | paid in the evening when payment date reached | `marketing-contracts.ts:821-833` |
| Payment posting | cash debit, receivables credit, optional haircut | `marketing-contracts.ts:843-870` |
| Status transitions | `open -> pending_payment -> settled`, or `defaulted` | `marketing-contracts.ts:1419-1446` |
| Deadline wall | delivery + payment deadlines for open/pending contracts | `engine/observe-alerts.ts:525-553` |
| Missed deadline | delivery remains due each Night; shortfall creates buyback lien | `marketing-contracts.ts:1334-1409` |

## Trace

Each Night settles contracts whose delivery slot and date have arrived. Deferred-pay receivables convert to cash on the payment date. A missing delivery produces a shortfall, a penalty payable and a scheduled buyback lien; it does not delete the contract. Deadlines are pushed to `namedDeadlines` with absolute year indices and enabling tools (`schedule_delivery`, `get_contract_settlement`), so cross-year delivery is visible.

## Gap

A due contract whose buyer is blacklisted is skipped with a bare `continue` (`marketing-contracts.ts:1075-1077`): no notice, no status change, no enabling tool. It stays "open" and due forever.

## Stage verdict

**Partially functional.** Deadlines and payments are wired; the blacklisted-buyer branch is silent.
