# Stage 6 — Channel separation

> **Audit config:** seed `1` (recorded, not executed); ruleset `realism_v1`; opening scenario `standard`; horizon 365 days / 1,460 ticks. Runtime **not re-probed**. Evidence: **source-verified** unless marked otherwise.

**Stage verdict: Partially functional.** Every sale outlet enforces the same unit/grade/standing gates and each channel rejects the other enterprise's lot at the handler layer. One High finding: the two flower-facing actions cannot be expressed through the provider-facing schema, so a schema-conforming agent cannot actually reach the florist channel (MX-FF-06).

## Evidence matrix

| Claim | Evidence class | Source symbol / location | Result |
| --- | --- | --- | --- |
| `sell_direct` registered once, markets domain | source-verified | `tools/registry/market-channels.ts#marketChannelsToolEntries:265`, entry `:466-472` | Pass |
| `sell_spot`, `sell_product`, `sign_specialty_contract` registered once each | source-verified | `tools/registry/markets-tool-sell-spot.ts:128`; `tools/registry/markets.ts:912`; `tools/registry/markets-specialty.ts:368` | Pass |
| Flower channels: `florist_direct` (florist_a/b/c, bunch, +18%), `flower_cull` (cull, bunch, -60%) | source-verified | `catalog/data/markets/markets.json` channel rows; `isCullChannel`, `channelAcceptsGrade` in `market-channels.ts` | Pass (MX-06 resolved) |
| Oilseed channel: `oil_crush` = `sunflower`, `lb`, capacity_unit `lb` | source-verified | `catalog/data/markets/markets.json` `oil_crush` row; `unit_by_crop.sunflower: 'lb'`; `market-channels.ts:1161-1170` (test-weight bu→lb conversion) | Pass |
| `sell_direct` rejects a flower lot under a non-flower crop label | source-verified | `market-channels.ts:647-666` (`isFlowerLot(requestedLot) && !isFlowerCropId(crop)` → `UNIT_MISMATCH_CODE`) | Pass |
| `sell_direct` rejects wrong-unit lots before price/capacity | source-verified | `market-channels.ts:628-646`; `channel.crop_ids` check `:539-555` | Pass |
| `sell_spot` refuses ornaments (no bushel quote) | source-verified | `engine/markets.ts#spotQuoteForLot:858-861` → `bushelOnlyLotBlock`; `allowOrnamental` only from direct buyer | Pass |
| Caller price/grade keys ignored and echoed | source-verified | `market-channels.ts:922-930` (`IGNORED_SALE_PRICE_ARGS`); `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` | Pass |
| Buyer standing gate before price/capacity | source-verified | `engine/buyer-standing.ts#buyerStandingBlock:222`; `market-channels.ts:490-501` (AUD-03 resolved) | Pass |
| IP settlement: `identityPreservedSettlementCents`, `cleanoutComplete` gates | source-verified | `engine/specialty-contracts.ts#identityPreservedSettlementCents:356`, `#cleanoutComplete:280`, `#cleanoutHoursRequired:241`, `#MAX_IP_PREMIUM_CENTS_PER_BU`/`#MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU:184` | Pass |
| Settle price is engine-authoritative | source-verified | `engine/market-sale-paths.ts#settledLotPriceCents:476`, caller price never read; `GRADE_DISCOUNTS` one canonical table | Pass |
| **Provider schemas drop `crop`/`quantity`/`lotId` from `sell_direct` and `settle_florist_demand`** | source-verified | `registry.ts#mutationToolArgKeys:392-413` + descriptions at `market-channels.ts:470-472` and `diversification.ts:604-605`; neither tool in `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:297` nor `registry.ts#REQUIRED_TOOL_ARGS` | **Fail — MX-FF-06** |

## Complete trace

- **Public tool / action and schema.** `sell_direct` action on `marketChannelsToolEntries` (`market-channels.ts:466`, phase `M/A/E`, markets domain, no hand-written `inputSchema`); `settle_florist_demand` (`diversification.ts:600`, phase `M/A/E`, markets domain, no hand-written `inputSchema`); `get_flower_enterprise_budget` (`diversification.ts:563`) keeps `cropId` in its read schema because "crop" is in its description. Dispatch validation is the broad `validationInputSchema` (`registry.ts#validationSchemaFor`, `tool-validation.ts`), so direct dispatcher calls with `crop`/`quantity`/`lotId` validate — the defect is provider-surface only.
- **Registration and availability predicate.** `TOOL_REGISTRY:844`; `availableToolsForState:1054` admits markets tools in `M/A/E`; no livestock-only gate applies to `sell_direct`. `buyerStandingBlock` and `contractReviewBlock` are runtime gates inside the handler, not registration predicates.
- **Handler.** `sell_direct` handler (`market-channels.ts:472-...`): byproduct gate → standing block → review block → channel lookup → `channel_type` check → `crop_ids` check → certification → quantity → lot resolution → unit mismatch → flower-in-non-flower-channel block → grade acceptance → cooling gate → caller-price echo → certification outcome → `channelPrice` → `settledLotPriceCents` → labour/capacity → ledger. `sell_spot` (`markets-tool-sell-spot.ts`) and `sign_specialty_contract` (`markets-specialty.ts:368`) share `settledLotPriceCents` and `buyerStandingBlock`.
- **Engine mutation.** `consumeInventoryQuantity` (`storage-logistics.ts:873`) removes the sold quantity; `recordBuyerSale` updates standing; `postLedgerEntry` debits inventory and credits `crop_sales` and `cash`; `directSalesCounterKey` increments the channel/crop/unit bucket.
- **Scheduler / Night caller.** Sale tools are synchronous mutations (no work order). Night `createMarketSystem` closes prices and accrues due collections; `buyerStandingBlock` reads persisted standing; no Night system settles a flower sale that a tool did not post.
- **Persisted state and invariants.** `assertStateInvariants` (`invariants.ts:127`) reconciles `finance.cashCents` to the ledger; `assertCoopState`, `assertHistoryAndGradedLots` bound related seams; lot quantity cannot go negative by `consumeInventoryQuantity` guard.
- **Observation / alert.** `get_market_offers` (`observe.ts:1716`) and sales observation slices publish capacity, premium and accepted grades; standing/expiry alerts name enabling tools (`appeal_contract_default`, `build_structure`/`repair_structure` for cooler).
- **Ledger / NAV settlement.** `settledLotPriceCents` returns a state-derived payable; caller price keys are echoed in `ignoredArgs`; the sale posts once per lot/order. The florist premium realization gap is filed as MX-FF-07 (stage 7).
- **Exact source symbols.** `tools/registry/market-channels.ts#marketChannelsToolEntries`, `#sell_direct`, `#gradeAccepted`, `#channelAcceptsGrade`; `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`; `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `engine/market-sale-paths.ts#bushelOnlyLotBlock`, `#settledLotPriceCents`; `engine/buyer-standing.ts#buyerStandingBlock`; `engine/specialty-contracts.ts#cleanoutComplete`, `#identityPreservedSettlementCents`.
- **Evidence class.** **source-verified**; channel terms are **committed-artifact** (`catalog/data/markets/markets.json`, `lat.md/marketing-channels.md`).

## Guard checks

- **Exposed:** one registry entry per sale tool; but the exported `inputSchema` for two tools fails to admit the handler's required aliases (MX-FF-06).
- **Reachable:** standing, certification, cooler and cash gates are real and disclosed; a suspended buyer is refused with `BUYER_SUSPENDED` + `appeal_contract_default`.
- **Executed:** handler validation, normalization and idempotency route to the real sale; rejection codes are specific (`UNIT_MISMATCH_CODE`, `UNACCEPTED_GRADE`, `NO_SUCH_LOT`, `BUYER_SUSPENDED`, `COOLING_REQUIRED`, `COOLER_FULL`).
- **Effective:** each outlet consumes persisted lot unit/grade/standing; a `bunch` cannot settle as a pound or bushel; a `sunflower` lb lot cannot enter `florist_direct` (`crop_ids` + unit gate).
- **Observable / recoverable:** caller-price aliases are echoed in `ignoredArgs`; cull lots route to `flower_cull`/disposal; no destructive rejection.
- **Settled / durable / repeatable:** once-keyed ledger postings survive tick/year rollover; storage quantity decrements monotonically.

## Finding filed at this stage

- **MX-FF-06 (High)** — provider schemas drop the florist sale/demand-settlement arguments. See `findings-and-fixes.md#MX-FF-06`.
