# Stage — Premium

Audit lens: Conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

## What this stage checks

Is the cap enforced in real cash?

## Sources consulted (re-run)

`specialty-contracts.ts#ipPremiumCents`, `#identityPreservedSettlementCents:323`; `markets-specialty.ts:~1349`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`.

## Verified result

WORKS — `MAX_IP_PREMIUM_CENTS_PER_BU` (500) is applied and the premium reaches cash.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
