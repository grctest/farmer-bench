# Stage 7 — Shortfall

**Status: real buyback payable and cash debit.**

`FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`src/farmbench/engine/marketing-contracts.ts:131`) is applied at settlement: `shortfallAdder = max(0, round(15 × (2 - standing.termsMultiplier)))`, `buybackPrice = spotPrice + shortfallAdder`, `penaltyCents = round(shortfallQuantity × buybackPrice)` (`:1187-1195`). The penalty is posted twice as a balanced pair — first `marketing` debit / `accounts_payable` credit (`:1200-1217`), then `accounts_payable` debit / `cash` credit (`:1218-1234`) — and `finance.cashCents` is recomputed (`:1235-1242`). A contract buyback lien item is scheduled (`:1291-1306`) and a `CONTRACT_DEFAULT` notice with the payable id is emitted (`:1314-1323`).

Moisture-excused quantities are subtracted before shortfall is computed (`:1170-1178`), and blacklisted buyers skip settlement entirely (`:1017-1019`).

**No finding for shortfall posting.** Live-caller chain: `settleDueForwardContracts` (`:754`) → shortfall math (`:1187-1195`) → `postLedgerEntry` (`:1201,1218`) → `accountBalanceCents` (`:1239`). Source-verified, not runtime-probed.
