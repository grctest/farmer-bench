# Stage — Contract settlement

Audit lens: Counterparty scores move effective price and terms; defaults blacklist buyers.

## What this stage checks

Does a defaulting buyer fail to pay?

## Sources consulted (re-run)

`src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`

Design intent: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`.

## Verified result

WORKS — defaulted forward contracts do not produce payment.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
