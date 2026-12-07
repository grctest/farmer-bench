# Stage 4 — Collection

Delivery settlement, deferred-pay receivables, buyer default, `appeal_contract_default`
(`M/A/E`), Night collection.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `appeal_contract_default` in `REQUIRED_TOOL_ARGS` `src/farmbench/tools/registry.ts:335-338` |
| Reachable | Pass | source-verified | existing default marker + evidence |
| Executed | Pass | source-verified | `settleDueCollections` `marketing-contracts.ts:316`; `settleDueForwardContracts` `:812` |
| Effective | Pass | source-verified | `buyerDefaultKey`, `clearBuyerDefaultMarkers`, `appealEvidenceSatisfied` (`marketing-contracts.ts`) |
| Observable | Pass | source-verified | blacklist refusal + appeal tool (`:481-490`) |
| Settled/durable | Pass | source-verified | receivables on deferred-pay contract (`:666-671`); one-time settlement (`settlementCents`) |
| Repeatable | Pass | source-verified | settlement status prevents double pay |

## Trace

- Engine mutation: contract delivered/shortfall/`settlementCents`, receivable.
- Night caller: collection pass in the finance/market Night order.
- Ledger/NAV: cash and receivable; `computeNav` includes receivables.
- Source symbols: `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`,
  `src/farmbench/engine/marketing-contracts.ts#clearBuyerDefaultMarkers`.

Stage verdict: **fully functional** (source-verified).
