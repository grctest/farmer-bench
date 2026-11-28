# Stage — Price effect

Audit lens: Counterparty scores move effective price and terms; defaults blacklist buyers.

## What this stage checks

Does reputation change cash?

## Sources consulted (re-run)

`reputation.ts#reputationPriceMultiplier:106`; `market-system.ts#counterpartySalePriceCents`; `buyer-standing.ts#buyerStandingBlock`

Design intent: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`.

## Verified result

WORKS — price moves with score; a blacklisted buyer is refused before quoting.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
