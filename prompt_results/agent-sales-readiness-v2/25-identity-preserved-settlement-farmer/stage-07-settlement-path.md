# Stage — Settlement path

Audit lens: Conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

## What this stage checks

Does the specialty settlement tool reflect cash/receivables?

## Sources consulted (re-run)

`tools/registry/markets-specialty.ts` settlement entry

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`.

## Verified result

WORKS at source level — the tool settles from gate outcome; however the committed persona scenario does not exercise it.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01)

## Fix pointer

Add a real specialty-driver scenario.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
