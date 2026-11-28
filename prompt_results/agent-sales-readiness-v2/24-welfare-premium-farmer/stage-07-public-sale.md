# Stage — Public sale

Audit lens: Welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance.

## What this stage checks

Is the engine quote used and are caller prices rejected?

## Sources consulted (re-run)

`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `PRODUCT_PRICE_ARGS`

Design intent: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`.

## Verified result

WORKS — Caller-supplied prices are rejected at the sale handlers (`PRODUCT_PRICE_ARGS` / explicit `INVALID_SALE` branches), so the engine-derived quote is authoritative.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
