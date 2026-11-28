# Stage 7 — Shortfall

Design intent: undelivered quantity must trigger a real buyback payable, not a notice.

**Status: real buyback payable and cash debit. (source-verified)**

`FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`src/farmbench/engine/marketing-contracts.ts:131`) is applied at settlement: `shortfallAdder = max(0, round(15 × (2 - standing.termsMultiplier)))`, `buybackPrice = spotPrice + shortfallAdder`, `penaltyCents = round(shortfallQuantity × buybackPrice)` (`:1187-1195`). The penalty posts as a balanced pair — `marketing` debit / `accounts_payable` credit (`:1200-1217`), then `accounts_payable` debit / `cash` credit (`:1218-1234`) — and `finance.cashCents` is recomputed (`:1235-1242`). A buyback lien item is scheduled (`:1291-1306`) and a `CONTRACT_DEFAULT` notice emitted (`:1314-1323`). Moisture-excused quantities are subtracted first (`:1170-1178`); blacklisted buyers skip settlement (`:1017-1019`).

**No finding for shortfall posting.**

Live chain: `settleDueForwardContracts` (`:754`) → shortfall math (`:1187-1195`) → `postLedgerEntry` (`:1201,1218`) → `accountBalanceCents` (`:1239`).
