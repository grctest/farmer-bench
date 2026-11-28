# Stage — Care actions

Audit lens: Welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance.

## What this stage checks

Can care actions move the welfare score upward?

## Sources consulted (re-run)

`src/farmbench/tools/registry/animal-care.ts`; `src/farmbench/engine/livestock-welfare.ts`

Design intent: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`.

## Verified result

WORKS — care procedures are live state mutations feeding `herdWelfare`.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
