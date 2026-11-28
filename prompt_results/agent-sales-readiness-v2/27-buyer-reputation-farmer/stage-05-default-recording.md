# Stage — Default recording

Audit lens: Counterparty scores move effective price and terms; defaults blacklist buyers.

## What this stage checks

Does a default mutate standing durably?

## Sources consulted (re-run)

`reputation.ts#recordDefaultReputation:255`; `marketing-contracts.ts` blacklist push

Design intent: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`.

## Verified result

WORKS — defaults persist a standing change and push the buyer to the blacklist.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
