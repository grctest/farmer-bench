# Gate 8 — Valued and refused correctly (`cover_mix`)

Verdict: **Pass with caveats** [source-verified]. No outlet can turn a cover into cash, grade or a sale lot. The guard that does the work is not the one the prompt names, and the one catalog channel that mentions the crop is inert.

## Trace tuple

- **Public tool/action and schema**: `sell_spot`, `settle_elevator`, `sell_direct`, `sell_product`, `donate`, `harvest_field`, `haul_load`.
- **Registration/availability predicate**: normal market/field-work entries.
- **Handler**: `sellSpotToolEntries`, `marketsToolEntries`, `marketChannelsToolEntries`, `donate` in community entries, harvest logistics.
- **Engine mutation**: none for a cover lot because no cover lot can exist; refusal is returned before cash or inventory moves.
- **Scheduler/Night caller**: n/a.
- **Persisted state**: no `cover_mix` inventory lot is created.
- **Observation/alert**: `UNSELLABLE_CROP` refusal with `disposal`; field status `unsellable: true` [source-verified: `observability.ts` 1151-1153].
- **Recovery action**: terminate/grazing; there is nothing to sell.
- **Buyer/disposal gate**: `harvestToInventory` refuses `handling_class === 'cover_crop'` or `basePriceCentsPerUnit === null` [`src/farmbench/engine/harvest.ts` 808-816]; `settledLotPriceCents` returns zero payable plus `unsellableCropRefusal` when the base price is null or the graded market price is ≤0 [`src/farmbench/engine/market-sale-paths.ts` 144-154, 605-623]; `harvestZone` throws `UNSELLABLE_CROP` for a `cover_mix` zone [`src/farmbench/engine/crop-zones.ts` 1242-1246].
- **Ledger/NAV settlement**: the only cover cash is the soil-service credit (`cash` debit / `other_income` credit) posted by `applyCoverTermination` [`crop-operations.ts` 1541-1557]; it is reported by `soilServiceCreditCents` [`scoring.ts` 1159-1176].
- **Exact source symbols**: `harvestToInventory`, `unsellableCropRefusal`, `settledLotPriceCents`, `harvestZone`, `isCatalogCropId`, `cover_mix_service`.
- **Evidence class**: source-verified; no sale attempt executed.

## Findings

- **Positive:** the null-price refusal is unconditional and reached before the counterparty/market fallback terms, so a booked lot value or reputation cannot turn a zero quote into cash [`market-sale-paths.ts` 605-638]. A cover lot cannot be minted in the first place, so donation/insurance/collateral outlets never see one.
- **Caveat (Low): `isCatalogCropId` is not a null-price guard.** It only checks membership in the 17-id tuple and is used solely by `findCropDefinition` [`src/farmbench/catalog/schemas.ts` 92; `src/farmbench/catalog/crops.ts` 240]. The prompt's claim that this guard is what refuses a cover sale is not supported by source; the effective guards are `harvestToInventory`, `settledLotPriceCents` and `harvestZone`.
- **Caveat (Low): `cover_mix_service` is an inert channel.** `src/farmbench/catalog/data/markets/markets.json` lines 178-188 declares a contract channel named "Cover-mix soil service (no sale outlet)" with no premium, capacity or labour terms, and no source file references it. It neither mints nor pays anything; it should be removed or documented as display-only.
- **No bypass found:** no fallback factor applies after a zero/null quote, and no cover lot exists to launder through donation, futures, insurance or collateral in source.
