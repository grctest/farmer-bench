# Stage 5: Default recording

**Auditor question.** Call recordDefaultReputation; does a default mutate standing durably?

## Design claim

A default should both drop the score and mark the buyer for downstream gates.

## Source-verified evidence

`engine/reputation.ts#recordDefaultReputation:255-266` applies a -25/-30 hit through `adjustReputation`. `engine/marketing-contracts.ts#settleDueForwardContracts:754+` calls it at `:941` and `:1281` and separately pushes the buyer into `extendedSystems.marketSalePaths.blacklistedBuyers` (`:883-887`, `:1266-1270`) and docks `counterpartyStanding` by 25. The reputation band becomes `blacklisted` below 15 (`reputation.ts:94-103`).

## Runtime / artifact evidence

Source-verified dual write; no default was dispatcher-observed in the seed-1 crop-only year.

## Verdict

**WORKS — durable score drop plus explicit blacklist marker.**

## Fix

None.

