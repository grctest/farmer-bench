# Stage 5 — Shrink and fees

Design intent: `elevatorScaleShrink` and `elevatorDryingFeeCents` must be deducted from paid bushels/cash, not merely reported.

Current source: `elevatorDryingFeeCents` at `engine/elevator.ts:185`, `elevatorScaleShrink` at `:227`. Live settlement callers: `tools/registry/markets-tool-sell-spot.ts:453-467` (spot sale), `community.ts:553-564,896-907` (coop/delivery), `logistics.ts:1531,1541` (haul/delivery), `engine/marketing-contracts.ts:1106-1133` and `engine/market-system.ts:1230` (contract/Night). Buyer-term moisture dockage is applied at `elevator.ts:604`. `buildSettlementTicket` (`elevator.ts:871`) carries these into the ticket; `sellSpotLot` posts cash/ledger (`engine/markets.ts:838-910`).

Verdict: **works.** The "notice-only fee" suspicion is false; both helpers change paid quantity and cash. [source-verified]
