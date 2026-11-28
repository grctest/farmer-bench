# Stage — Contract and tools

Audit lens: Conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

## What this stage checks

Is `specialtyMarketToolEntries` fully exposed through the dispatcher?

## Sources consulted (re-run)

`src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`.

## Verified result

WORKS — sign/document/sample/settle entries are registered; caller-supplied gate flags are ignored.

## Findings

No open finding at this stage.

## Fix pointer

No change.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
