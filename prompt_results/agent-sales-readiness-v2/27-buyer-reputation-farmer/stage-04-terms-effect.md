# Stage — Terms effect

Audit lens: Counterparty scores move effective price and terms; defaults blacklist buyers.

## What this stage checks

Do better scores buy better contract terms?

## Sources consulted (re-run)

`reputation.ts#reputationTermsMultiplier:112`; `marketing-contracts.ts`

Design intent: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`.

## Verified result

WORKS at source level — the multiplier feeds contract terms; it is not exposed in observation.

## Findings

Linked findings: [F-03](findings-and-fixes.md#f-03)

## Fix pointer

Publish the multiplier.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
