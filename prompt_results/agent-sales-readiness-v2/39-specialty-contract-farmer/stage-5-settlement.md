# Stage 5 - Settlement

Does `identityPreservedSettlementCents` post the programme premium to cash or a receivable?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Helper | `src/farmbench/engine/specialty-contracts.ts:361-380` | source-verified |
| Live caller | `src/farmbench/tools/registry/markets-specialty.ts:1373-1378` | source-verified |
| Premium cap | `MAX_IP_PREMIUM_CENTS_PER_BU` (`market-sale-paths.ts`), applied at `markets-specialty.ts:1352-1357` | source-verified |
| Payable composition | `ipPayableCents = max(0, ipBase - oversupply - shortfall)` (`:1398-1406`) | source-verified |
| Cash posting | `postSpecialtySettlement` (`:1736+`) called at `:1593-1631` | source-verified |
| Failed lot | helper returns commodity less 40c/bu (`specialty-contracts.ts:379`) | source-verified |
| Caller premium rejected | `ipPremiumCentsPerBu` in ignored list (`:1358-1372`) | source-verified |

## Trace

When gates are persisted, `passedSpec` is `gates.allMet` and the premium is the programme's published per-bushel rate capped at the global IP ceiling (converted to pounds for oilseed weight lots). The helper adds the premium on success and applies `failedLotPriceCents` on failure. The payable amount is then posted by `postSpecialtySettlement`, which books cash and removes the lot. When no persisted gates exist, the commodity amount is used instead.

## Result

Functional. Premium and discount are real settlement, not memo fields, and the caller cannot set either.
