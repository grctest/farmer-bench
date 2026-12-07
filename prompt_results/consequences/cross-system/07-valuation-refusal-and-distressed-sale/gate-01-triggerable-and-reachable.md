# Gate 01 — Triggerable and reachable

A public sale, delivery, processing, auction, custom-work or Night path can create each
degraded/encumbered condition.

| Condition | Public path | Evidence |
|---|---|---|
| Heat-damaged / sprouted grain | `manage_storage` dry + harvest germination | source-verified `drying.ts:450-603`, `market-sale-paths.ts:505-549` |
| Withdrawn / quarantined animal | treat, then sell/process/auction | source-verified `livestock-sale-gate.ts#livestockSaleGate` |
| Suspended buyer | repeated refusal / default then sale | source-verified `buyer-standing.ts#recordBuyerSale`, `market-system.ts#DELIVERY_MISS_PENALTY_CENTS_PER_BU` |
| Unit mismatch | route bunch/weight lot to bushel outlet | source-verified `market-sale-paths.ts:283-304` |
| Caller override | pass price/grade to a sale tool | source-verified `runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs` |
| Lien on fish/machine | carry lien then sell | source-verified `lender.ts:834`, `crop-animal-expansion.ts:674` |
| Duplicate settlement | replay ticket/auction/custom work | source-verified `elevator.ts:1252`, `finance.ts#customWorkCompletionKey` |

Registration flows through `TOOL_REGISTRY` → `availableToolsForState` → `invokeTool`
(`tools/registry.ts`, `runner/dispatcher.ts`). Verdict: **pass** (source-verified).
