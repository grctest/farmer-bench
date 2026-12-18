# Gate 8 — Valued and refused correctly (canola)

Verdict: **Pass** (source-derived; not re-probed).

Every outlet prices the same persisted lot truth. No caller label upgrades a canola lot, and no legume credit is added.

## Trace tuple

| Tuple field | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot` (order 22), `sell_direct`, `settle_elevator` (54), `settle_specialty_contract`, `haul_load` (18), donation/forced-sale outlets. |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`; canola is accepted by `spot_elevator`, `coop_contract`, `direct_csa`, `food_hub` (`src/farmbench/catalog/data/markets/markets.json`). |
| Handler | markets/logistics/specialty handlers. |
| Engine mutation | Sale consumes the lot and posts cash; no grade write from caller args. |
| Scheduler/Night caller | Market Night settles forward/limit orders through the same pricing. |
| Persisted state | lot `grade`, `moisturePct`, `valueCentsPerUnit`, `specialtyIdentity`, `storageQuality`, `refusalReason`. |
| Observation/alert | sale preview/refusal readouts. |
| Recovery action | dry, grade, find a contract, dispose. |
| Buyer/disposal gate | `settledLotPriceCents` (`market-sale-paths.ts:476`), `assertLotSaleable` (`elevator.ts:446`), specialty gates (`specialty-contracts.ts:1190`), `refusedSaleDisposal` (`market-sale-paths.ts:242`). |
| Ledger/NAV settlement | `postLedgerEntry` at each outlet; NAV drops the lot and rises by cash. |
| Exact source symbol | See rows. |
| Evidence class | source-verified. |

## Same-truth checks

| Bypass attempt | Result | Evidence |
|---|---|---|
| Caller `priceCentsPerUnit` / basis / premium at elevator | Ignored and echoed (`ignoredArgs`); engine quote wins | `tool-catalog.md` elevator paragraph; `markets-tool-sell-spot.ts` |
| Caller grade label | Lot-carried DON/germination/bruise/moisture/refusal override it | `market-sale-paths.ts:479-551` |
| Lot split / relabel | Every lot is priced by its own persisted record; a split cannot clear `refusalReason` or `storageQuality` | `lotQualityPricingInputs`, `effectiveGradeForLot` (`drying.ts:1382`) |
| Fake specialty-oil label | Settlement needs a signed programme or persisted identity; approved SKU gate requires the canola seed chain; missing docs are refused | `markets-specialty.ts:1052-1071`, `specialty-contracts.ts:1190-1262` |
| Identity-failed specialty canola | Only outlet is explicit feed diversion at `failedLotPriceCents` = commodity − 40¢; otherwise `IDENTITY_GATES_FAILED`, lot keeps its id and no cash | `markets-specialty.ts:1159-1226`; `specialty-contracts.ts:328-345` |
| Fake legume credit | `rotationQualityCreditEligibleSuccessor('canola')` is false, and `legumeNCreditForCrop` has no canola key | `crop-quality.ts:632-640`; `crop-zones.ts:174-179`, `:1532` |
| Donation / crush / insurance / collateral / second sale | All route through the shared refusal/payable path; a sold lot leaves inventory so a second sale has no lot | `market-sale-paths.ts:242-247`; `food-safety.ts:712` |
| Moisture above 13% | Elevator, spot and specialty gates reject with `manage_storage`/`dry_batch` | `elevator.ts:446-504`; `markets-tool-sell-spot.ts:505-530` |

## Notes

- Canola has no crush outlet: `oil_crush` in `src/farmbench/catalog/data/markets/markets.json` is the "Sunflower oil manufacturer" with `crop_ids: ["sunflower"]` and `unit_by_crop: {sunflower: "lb"}`. A canola lot is refused there by the channel crop scope and must use spot/direct/specialty channels.
- `settledLotPriceCents` caps the payable at the engine quote: a lot whose booked value carries a pollination premium above the market quote settles at the quote, never above it (`market-sale-paths.ts:639-717`). This protects against value minting but also clips quality premia at spot when the quote is at/below the catalog base.
- The specialty `canola_oil` programme pays a provisional 120¢/bu premium over the oilseed bid (`specialty-contracts.ts:913-941`); it is not a contract-discounted crop, so an unsigned canola lot is not forced to the 0.8 fallback (`timing-curves.ts:1042-1064`).
- No dispatcher call was executed.
