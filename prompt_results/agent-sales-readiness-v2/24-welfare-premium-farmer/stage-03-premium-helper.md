# Stage — Premium helper

Audit lens: Welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance.

## What this stage checks

Does a score above 65 raise cash?

## Sources consulted (re-run)

`src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier:69`; `tools/livestock/registry-livestock-sales.ts:827,1277`

Design intent: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`.

## Verified result

WORKS — `sellLivestockProduct` multiplies the catalog quote by the helper and echoes score/multiplier; caller labels are ignored.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
