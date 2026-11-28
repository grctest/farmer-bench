# Stage — Failed lot

Audit lens: Conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

## What this stage checks

Does a failed gate discount or reject the lot?

## Sources consulted (re-run)

`specialty-contracts.ts#FAILED_LOT_DISCOUNT_CENTS_PER_BU:40`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`.

## Verified result

WORKS — failed lots take the 40c/bu discount or rejection.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
