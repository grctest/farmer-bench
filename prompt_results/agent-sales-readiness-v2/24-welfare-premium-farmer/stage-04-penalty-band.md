# Stage — Penalty band

Audit lens: Welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance.

## What this stage checks

Does a score below 50 apply a real penalty at settlement?

## Sources consulted (re-run)

`livestock-welfare.ts:71-74`; `registry-livestock-sales.ts:827`

Design intent: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`.

## Verified result

WORKS — the helper returns a sub-1 multiplier below the floor and the payout uses it.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
