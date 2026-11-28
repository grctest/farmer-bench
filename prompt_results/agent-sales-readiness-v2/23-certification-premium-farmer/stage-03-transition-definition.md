# Stage — Transition definition

Audit lens: Active certification multiplies sale price while a failed audit must remove it.

## What this stage checks

Is `ORGANIC_TRANSITIONAL_DEFINITION` honored by the sale path?

## Sources consulted (re-run)

`src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION:36`; `registry-livestock-sales.ts:716-726,977`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`.

## Verified result

WORKS — wildcard `crop_ids:['*']` makes the 9% transitional premium apply on livestock and spot outlets.

## Findings

Linked findings: [F-03](findings-and-fixes.md#f-03)

## Fix pointer

Document the wildcard requirement for animal products.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
