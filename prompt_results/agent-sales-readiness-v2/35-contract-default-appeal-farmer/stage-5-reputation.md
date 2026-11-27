# Stage 5 — Reputation

**Status: standing and reputation loss are observable and priced.**

`recordDefaultReputation` (`src/farmbench/engine/reputation.ts:255-267`) applies `hit = lostCents > 100_000 ? 30 : 25` and records a `forward contract defaulted` adjustment. It is live from `settleDueForwardContracts` at `marketing-contracts.ts:941` (buyer-default haircut) and `:1281-1285` (seller shortfall). The same block lowers `counterpartyStanding[buyer]` by 25 for buyer default (`:888-891`) and by `defaultOutcome.standingHit` for seller default (`:1271-1277`).

The loss reaches price through `getBuyerStanding`/`counterpartySalePriceCents` (`engine/market-system.ts:1040-1061`) and `settledLotPriceCents` (`engine/market-sale-paths.ts:230-244`), and is readable via `get_market_standing` (`tools/registry/market-channels.ts:311-330`).

**No finding for the loss itself.** Note for the appeal stage: `APPEAL_REPUTATION_RESTORATION_POINTS = 30` (`marketing-contracts.ts:160`) is applied by `restoreDefaultReputation` (`:189-212`) on a granted appeal, so a small default (`hit=25`) is over-restored by 5 reputation points. Low severity; fix by storing the actual hit on the default marker and restoring that amount rather than a flat 30.

Live-caller chain: `settleDueForwardContracts` (`:941,1281`) → `recordDefaultReputation` (`reputation.ts:255`) → `reputation.counterparties` → `get_market_standing` and pricing helpers. Source-verified, not runtime-probed.
