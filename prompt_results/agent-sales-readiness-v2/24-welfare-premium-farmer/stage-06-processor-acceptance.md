# Stage — Processor acceptance

Audit lens: Welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance.

## What this stage checks

Does a low score reject or reprice a load?

## Sources consulted (re-run)

`tools/registry/markets.ts:1294-1345`; `livestock-processing.ts#processorDeliveryAcceptance`

Design intent: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`.

## Verified result

PARTIAL — low score rejects (`DELIVERY_REJECTED`) and accepted loads reprice via `processorTransportSettlement` and `processorStanding.priceMultiplier`; `deliveryAcceptance.priceMultiplier` is computed but never applied, so accepted loads lose no weight price.

## Findings

Linked findings: [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Apply or delete the redundant multiplier to prevent future divergence.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
