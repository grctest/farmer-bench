# 06 — Channel separation

## Scope

`sell_direct` for flower bunches versus `sell_product`, `sell_spot`, and `sign_specialty_contract` for sunflower; verify `identityPreservedSettlementCents`, `cleanoutComplete`, caller-price rejection through `settledLotPriceCents`, buyer standing, and that each channel rejects the other enterprise's lot.

## Context

Seed `--seed 1` (not run); ruleset `standard`; opening `F-001` zones; horizon 365 days. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Check | Tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alerts | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Florist direct sale | `sell_direct` (`channel`, `crop`, `quantity`/`qty`, `lotId`; permissive fallback schema) | `marketChannelsToolEntries` order 78, phase `M/A/E` | `sell_direct` | validates channel crop scope, unit `bunch`, accepted grades (`florist_a/b/c`), capacity and daily counter; calls `sellSpotLot` with engine price | sale is synchronous | daily counter keyed `channel:crop:unit:year:day`; `directSales` persisted; buyer standing recorded | `get_market_channels` rows; `CAPACITY_EXCEEDED`, `UNACCEPTED_GRADE`, `UNIT_MISMATCH`, `COOLING_REQUIRED` | `sellSpotLot` posts cash + inventory consumption; labour debit | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct`) | source-verified |
| Flower channel catalog | `get_market_channels` | quotes registry | reads `markets.json` | none | n/a | `florist_direct` 18% / 2,400 bunch/day / morning; `flower_cull` -60% / 900 / afternoon | `enablingTool: sell_direct` | none | `src/farmbench/catalog/data/markets/markets.json`; `src/farmbench/engine/direct-channels.ts#channelSaleUnit`, `#channelAcceptsGrade`, `#isCullChannel` | source-verified |
| Sunflower spot/elevator | `sell_spot` (`crop`, `quantity`, `lotId`) | `sellSpotToolEntries` order 22, phase `E` | `sell_spot` | rejects flowers via `bushelOnlyCropBlock`; converts lb oilseed to bushel quote; settles through `sellSpotLot` | Evening close quote | `market.sellSpot` state | `UNPRICED_CROP`, `UNSELLABLE_CROP`, `INVALID_SALE` | cash + inventory | `src/farmbench/tools/registry/markets-tool-sell-spot.ts`; `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` | source-verified |
| `sell_product` routes crops | `sell_product` | `marketsToolEntries` order 52 | redirects crop ids and harvest lots to `sell_direct` via `cropSaleRedirectFor` (flower → `sell_direct`) | no sale on the redirect path | n/a | n/a | `VALIDATION_ERROR` with `redirect: ['sell_spot','sell_direct']` | none | `src/farmbench/tools/registry/markets.ts#sell_product`; `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | source-verified |
| IP sunflower contract | `sign_specialty_contract` (`programmeId: sunflower_oil`, `quantity`, `deliveryDay`) | `specialtyMarketToolEntries` order 31 | `sign_specialty_contract` | records contract with premium 120c/bu, documents, scheduled delivery | n/a | `extendedSystems.specialtyContracts`; capped | `get_specialty_terms`; `DELIVERY_WINDOW_NOT_OPEN` | none at signing | `src/farmbench/engine/specialty-contracts.ts` (`sunflower_oil` programme) | source-verified |
| IP settlement gates | `settle_specialty_contract` | `specialtyMarketToolEntries` | settlement resolves programme, identity gates, `cleanoutComplete`, `passedSpec` | `identityPreservedSettlementCents` posts commodity + premium (or failed-lot discount) | n/a | `settledLotIds`, identity record persisted | `IDENTITY_GATES_FAILED` with `enablingTool: sample_lot` | cash + inventory consumption | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#cleanoutComplete`; `src/farmbench/tools/registry/markets-specialty.ts` (~line 1533) | source-verified |
| Caller-price rejection | every sale path | n/a | price comes from `settledLotPriceCents`; caller price keys echoed in `ignoredArgs`; `sellSpotLot` enforces `priceIsStateDerived` | none | n/a | persisted lot grade/value | `ignoredArgs` in data | cash from engine quote only | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/markets.ts#sellSpotLot` | source-verified |
| Buyer standing gate | `sell_direct`, `sell_spot`, settlement | n/a | `buyerStandingBlock` | refuses blacklisted counterparties | n/a | `counterpartyStanding` | refusal code + `enablingTool` | none | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | source-verified |
| Cross-enterprise refusal | `sell_direct`, `settle_specialty_contract` | n/a | `sell_direct` rejects crop not in `channel.crop_ids`; rejects flower lot on non-flower crop; `settle_specialty_contract` rejects `isFlowerLot && programmeId !== FLORIST_PROGRAMME_ID`; florist programme has `unit: bunch`, `allowedCropIds` flowers | refuses before ledger | n/a | n/a | `VALIDATION_ERROR` / `UNIT_MISMATCH` / `SPECIALTY_PROGRAMME_REQUIRED` | none | `src/farmbench/tools/registry/market-channels.ts`; `src/farmbench/tools/registry/markets-specialty.ts` (~1182–1218) | source-verified |

## Findings

- **MXF-04 (Medium):** `get_market_offers` does not list the direct flower channels; `get_market_channels` does.
- Channel separation holds at source: `florist_direct` accepts only `cut_flowers`/`sunflower_flowers` in bunches with florist grades; `oil_crush` accepts only `sunflower` in pounds; `flower_cull` accepts only `cull` bunches; each rejects the other enterprise's crop/lot.
- `identityPreservedSettlementCents` is wired to the specialty settlement, and `cleanoutComplete` is used by the identity gate verdict.
- No caller-price or caller-grade path found into settlement.

## Status

- **Fully functional** for channel separation at source level; discovery gap recorded as MXF-04.
- Evidence class: `source-verified` only. Runtime probe: not performed.
- **Remediation (2026-12-31):** implemented and verified — `get_market_offers` now exposes the flower direct channels alongside `get_market_channels`. The pre-remediation findings above are retained as audit evidence. See `findings-and-fixes.md` Implementation status.

