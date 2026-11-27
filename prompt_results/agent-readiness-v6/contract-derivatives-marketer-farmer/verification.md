# Verification

Documents and symbols consulted for the contract and derivatives marketer.

**Audit frame:** seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Evidence classes used

- **source-verified** — derived by direct reads of current `src/` files in this snapshot.

- **committed-artifact** — root README/CHANGELOG or published reference files; dated evidence only.

- **historical** — earlier audit folders, consulted only as leads after source analysis.

- **runtime-probed** — none; no probe was authorized or performed.

## Design documents read

- `lat.md/marketing-channels.md`
- `lat.md/enterprise-economics.md`
- `lat.md/events-markets.md`
- `lat.md/finance.md`
- `lat.md/community-welfare.md`
- `lat.md/scoring.md`
- `lat.md/invariants.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- root `README.md`, root `CHANGELOG.md`

## Source files read / symbol-traced

- `tools/registry/markets.ts`
- `tools/registry/advanced-systems.ts`
- `tools/registry/market-channels.ts`
- `tools/registry/info-economy.ts`
- `tools/registry/market-rhythm.ts`
- `tools/registry/market-sale-redirect.ts`
- `tools/input-schema-fallbacks.ts`
- `tools/registry.ts`
- `runner/tool-validation.ts`
- `runner/dispatcher.ts`
- `engine/markets.ts`
- `engine/marketing-contracts.ts`
- `engine/calibrated-finance.ts`
- `engine/options.ts`
- `engine/negotiation.ts`
- `engine/market-system.ts`
- `engine/market-rhythm.ts`
- `engine/marketing-plan.ts`
- `engine/lender.ts`
- `engine/observe.ts`
- `engine/state/invariants.ts`
- `engine/scoring.ts`

## Checks performed

- All 47 prompt §4 symbol/file pairs exist.
- Caller search: signForwardContract→markets.ts:454; forwardOfferPriceCents→markets.ts:539 and observe.ts:1580; settleDueForwardContracts→market-system.ts:322; settleDueCollections→marketing-contracts.ts:944; contractRollOutcome/CancelOutcome→advanced-systems.ts:1046/1186; buyerDefaultKey/clearBuyerDefaultMarkers/appealEvidenceSatisfied→market-channels.ts:168/240; openOptionPosition/settleOptionPosition→advanced-systems.ts:725/898; markOptionsToMarket/postOptionMarginCalls→market-system.ts:330/331.
- `settle_option` tool (advanced-systems.ts:872-898) checks only that the position exists, not `position.status`.
- `settleOptionPosition` (options.ts:398-405) returns zero cash for a non-open position, but `optionSettlementCashFlowCents` (:469-487) still returns `marginReleaseCents` for a short position and a negative settlement delta for an exercised short.
- `open_option` (advanced-systems.ts:685-745) validates catalog contract/side/quantity/strike but has no physical-grain/inventory gate.
- Caller underlying price and exercise flag are ignored at settlement (advanced-systems.ts:883-897).

## Limits and unresolved checks

- No runtime probe of the double-settle money-mint path or Night margin calls; the finding is source-derived arithmetic, not a claimed probe.
- No persona-specific 365-day profitability measurement.
