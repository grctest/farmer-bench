# Stage — Sale resolution

Audit lens: Active certification multiplies sale price while a failed audit must remove it.

## What this stage checks

Is `resolveCertificationSale` wired to the public sale tool?

## Sources consulted (re-run)

`src/farmbench/engine/certifications.ts#resolveCertificationSale:884`; `registry-livestock-sales.ts:716`, `registry/logistics.ts:1708`, `registry/market-channels.ts:916`, `registry/markets-specialty.ts:1710`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`.

## Verified result

WORKS — four outlets call it; caller prices are rejected.

## Findings

Linked findings: [F-03](findings-and-fixes.md#f-03)

## Fix pointer

Pass an explicit product category instead of `cropId: productId`.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
