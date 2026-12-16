# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Sale/processing/auction tools are registered: `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`, `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`.
- Admission: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`.
- Degraded/encumbered conditions are reachable through live paths: wet grain (`src/farmbench/engine/drying.ts`), withdrawal (`src/farmbench/engine/livestock-health.ts#recordTreatment`), liens (`src/farmbench/engine/lender.ts#recordCollateralPledge`), suspended buyer (`src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`), non-bushel lots (`src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`).
- Exception: the buyer-default marker has no writer (F-07-01), so that one refusal state is not reachable.

No refusal helper was counted as live without a caller.
