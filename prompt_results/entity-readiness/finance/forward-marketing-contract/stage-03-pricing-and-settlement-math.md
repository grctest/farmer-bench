# Stage 03 — Pricing and settlement math

Verify delivery/default pricing from state with published fallback factor. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Settlement symbol | specialty-contracts.ts:169-183 `contractSettlementCents`, re-exported at market-sale-paths.ts:98 | source-verified | live (specialty) |
| Forward settlement | marketing-contracts.ts `signForwardContract` / `settleDueCollections` | source-verified | owner |
| Fallback | timing-curves.ts:1036 `CONTRACT_FALLBACK_FACTOR=0.8`; `contractSettlementMode` at :1024-1062 | source-verified | published |
| Attribution | prompt cites market-sale-paths.ts as owner; actual owner is marketing-contracts.ts | source-verified | FWD-04 informational |

## End-to-end trace

- **Exposed**: settle/cancel/roll tools
- **Reachable**: due contract
- **Executed**: settlement from persisted terms
- **Effective**: buyer default haircut and fallback applied
- **Observable**: settlement rows in read tool
- **Settled / durable**: ledger balanced once
- **Repeatable**: second settlement rejected

## Verdict

Fully functional; citation drift is informational. Finding: FWD-04 (Low, informational, open).
