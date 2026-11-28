# Stage — Reputation state

Audit lens: Counterparty scores move effective price and terms; defaults blacklist buyers.

## What this stage checks

Are `COUNTERPARTY` scores real, persisted, observable state?

## Sources consulted (re-run)

`src/farmbench/engine/reputation.ts#COUNTERPARTY:18`; `engine/buyer-standing.ts#getBuyerStanding`

Design intent: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`.

## Verified result

WORKS — scores are persisted and read through a single accessor.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
