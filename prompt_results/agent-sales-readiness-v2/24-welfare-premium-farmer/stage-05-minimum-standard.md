# Stage — Minimum standard

Audit lens: Welfare scores above 65 pay a premium and below 50 penalize, including processor acceptance.

## What this stage checks

Is `WELFARE_MINIMUM_STANDARD` enforced on delivery?

## Sources consulted (re-run)

`livestock-welfare.ts:20`; `livestock-processing.ts:276,703,738`

Design intent: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`.

## Verified result

WORKS — the standard is re-exported and enforced as `DELIVERY_WELFARE_FLOOR` before acceptance.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
