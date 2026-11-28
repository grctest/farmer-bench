# Stage — Gate independence

Audit lens: Conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

## What this stage checks

Does every gate failure block the premium?

## Sources consulted (re-run)

`specialty-contracts.ts#specialtyIdentityGates`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`.

## Verified result

WORKS — gates are ANDed; each false gate blocks the premium.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
