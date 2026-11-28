# Stage — Orientation

Audit lens: Welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance.

## What this stage checks

Does `buildObservation` show welfare score and the 65/50 thresholds before marketing?

## Sources consulted (re-run)

`src/farmbench/engine/observe.ts:935-940`; `livestock-welfare.ts#WELFARE_MINIMUM_STANDARD:20`

Design intent: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`.

## Verified result

PARTIAL — score, band, `premiumMultiplier` and `eligible` are exposed; the 50 floor and 65 premium floor are not named fields.

## Findings

Linked findings: [F-03](findings-and-fixes.md#f-03)

## Fix pointer

Add `premiumFloor` and `minimumStandard` to the welfare slice.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
