# Stage 8 — Settlement and evidence

Design intent: a fixed-seed year must show value landing in cash/reputation and the appeal gate must change outcomes honestly.

**Status: cash and reputation effects are real; appeal restores status, not money. (source-verified)**

Default settlement is a real cash event: the 50% haircut reduces the posted receipt (`src/farmbench/engine/marketing-contracts.ts:781-811`), seller shortfalls debit a payable then cash (`:1200-1242`), standing falls (`:875-891,1271-1277`) and reputation falls (`reputation.ts:255-267`). The contract records `status:'defaulted'`, `shortfallQuantity`, `settlementCents` and a receipt (`:1336-1363`), observable through `get_market_standing` (`market-channels.ts:311`) and notices.

**Finding (medium, source-verified):** a granted appeal calls `restoreDefaultReputation` and adds +10 standing (`market-channels.ts:225-288`) but never credits cash; the haircut is explicitly a permanent write-off (`marketing-contracts.ts:916-927`, `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` at `:157`). An agent expecting money back will be wrong. Fix: post a disclosed partial recovery through `settleDueCollections` when granted (with a published rate), or report `cashRestoredCents:0` and `haircutPermanent:true` in the appeal result.

**Probe note:** no dispatcher run was executed; no runtime cash/reputation delta is claimed.

Live chain: `settleDueForwardContracts` (`:754`) → haircut (`:782`) → notice (`:916`) → `appeal_contract_default` (`:141`) → `restoreDefaultReputation` (`:286`).
