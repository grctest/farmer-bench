# Stage 8 — Settlement and evidence

**Status: cash and reputation effects are real; appeal restores status, not money.**

Default settlement is a real cash event: the 50% haircut reduces the posted receipt (`src/farmbench/engine/marketing-contracts.ts:781-811`), seller shortfalls debit a payable then cash (`:1200-1242`), standing falls (`:875-891,1271-1277`) and reputation falls (`reputation.ts:255-267`). The contract records `status:'defaulted'`, `shortfallQuantity`, `settlementCents` and a receipt (`:1336-1363`). These are observable through `get_market_standing` (`market-channels.ts:311-330`) and persisted notices.

**Finding (medium, source-verified):** a granted appeal calls `restoreDefaultReputation` and adds +10 standing (`market-channels.ts:225-288`) but never credits cash; the haircut is explicitly a "permanent written off" loss (`marketing-contracts.ts:916-927`, `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` at `:157`). An agent expecting the appeal to recover money will be wrong. Fix: either post a disclosed partial recovery through `settleDueCollections` when the appeal is granted (with a published recovery rate), or report `cashRestoredCents:0` and `haircutPermanent:true` in the appeal result so the outcome is explicit.

**Probe note:** no fixed-seed dispatcher probe was completed in this audit; no runtime cash/reputation delta is claimed. All figures are source-verified or clearly labelled committed reference data.

Live-caller chain: `settleDueForwardContracts` (`:754`) → haircut (`:782`) → notice (`:916`) → `appeal_contract_default` (`:141`) → `restoreDefaultReputation` (`:286`). Source-verified, not runtime-probed.
