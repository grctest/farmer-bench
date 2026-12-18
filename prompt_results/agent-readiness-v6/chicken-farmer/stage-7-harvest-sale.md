# Stage 7 - Harvest and sale

**Verdict: Partially functional**

All five outlet families exist and settle: egg collection into inventory with the egg/dozen conversion intact, on-farm `process_livestock` into spent-hen or meat-chicken lots, `send_to_processing` receivables, live-animal sell/auction, and `sell_product`. Cash, inventory and herd value post once through the ledger and the same sale gate guards each outlet. But the outlets do not value the same birds the same way: `process_livestock` mints meat at **live** weight x meat price with no dressing yield, fee, capacity or processor acceptance, so it pays about 39% more than `send_to_processing` for the same broilers (CHK-03). The egg-sale hint also points at the wrong tool (CHK-08).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Egg collection books an `egg`-unit lot; the egg catalog price is per dozen, so both collection and sale divide by 12 | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (lines 1585-1588); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (lines 612-615) |
| `process_livestock` consumes head, applies the sale gate, derives grade from persisted herd state (caller grade/weight ignored), and mints a catalog-priced lot | source-verified | `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (`process_livestock`, lines 1153-1526) |
| Meat-lot quantity for lb-priced products is live weight (`head x avgWeightKg / KG_PER_LB`); no dressing yield is applied | source-verified (defect) | `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` (lines 160-195) |
| `send_to_processing` applies 72% dressing for broilers, 74% swine, 62% feedlot, and pays spent hens per head | source-verified | `src/farmbench/tools/registry/markets.ts` (lines 1688-1725) |
| `send_to_processing` enforces processor slots, welfare acceptance, transport settlement, processor standing and books a receivable; `process_livestock` has none of those gates and books no fee | source-verified (defect) | `markets.ts` (lines 1583-1913) vs `animal-care.ts` (lines 1283-1503) |
| Live sale settles the state-derived cull quote, applies commission/transport, and records a movement; auction uses a seeded bid ladder and skips broiler maturity | source-verified | `registry-livestock.ts#sellLivestock`; `registry-livestock-depth.ts` (lines 269-520) |
| `sell_product` routes livestock products to `sellLivestockProduct` and applies spot friction after settlement | source-verified | `markets.ts` (`sell_product`, lines 909-1136) |
| `speciesForLivestockProduct` maps `eggs`/`spent-hens` -> layer and `meat-chicken` -> broiler | source-verified | `registry-livestock-sales.ts#speciesForLivestockProduct` |
| Caller price keys are rejected; grade/quality labels are ignored and echoed | source-verified | `PRODUCT_PRICE_ARGS`; `#sellLivestockProduct` (lines 517-530); `PRODUCT_PRICE_ARGS` uses in sold payloads |
| Residue fine and standstill-evasion fine are once-keyed | source-verified | `#residueFineOnceKey` + `postOnceKeyedLedgerEntry`; `src/farmbench/engine/livestock-sale-gate.ts#livestockEvasionFineOnceKey` |
| A processor-channel product sale removes live head only for the matching cull product | source-verified | `#sellLivestockProduct` (lines 1338-1388) |
| Processor pickups carry the crop-year index across day 365 | source-verified | `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`; `market-system.ts#settleDueProcessing` |

## Trace

| Outlet | Tool/action | Gate | Settlement |
|---|---|---|---|
| Egg / product sale | `sell_product product=eggs quantity=<eggs>` | `livestockProductGateBlock` (sale gate per lineage herd), `livestockLotWithdrawalBlock`, residue draw, `lotFoodSafetyBlock`, milk/honey/egg-specific gates, certification | Cash debit / sales credit; inventory book value to cost of goods; margin to `livestock_sales`; spot friction posted separately |
| On-farm processing | `process_livestock herdId headCount product=spent-hens|meat-chicken` | `livestockSaleGate` (incl. broiler maturity) | Removes head and herd value; debits inventory at lot value; credits `livestock`; gain/loss to `livestock_sales`; no cash |
| Processor delivery | `send_to_processing species|herdId headCount pickupDay` | `livestockSaleGate` + buyer standing + slot ledger + welfare acceptance + transport | Removes head/value; debits `receivables`; scheduled pickup pays cash on the due day |
| Live sale | `manage_livestock action=sell head` | `liveHeadSaleGateBlock` = gate + lot hold + apiary hold | Cash at net cull revenue; herd value removed; commission/transport priced |
| Economic cull | `cull_livestock headCount` | `liveHeadSaleGateBlock` | Cash at engine cull value; herd value removed |
| Auction | `manage_livestock action=auction headCount` | `livestockSaleGate` (immature live sale allowed) + lot hold | Seeded bid ladder, auction fees, cash |

## Egg/dozen conversion

- At collection: `unitsPerPriceUnit = 12` when the egg catalog unit is `dozen`; the inventory unit is then `egg`; the lot quantity is whole eggs and the lot value is `base_price x eggs / 12`.
- At sale: the same divisor is applied, so 12 eggs settle one dozen price. `quantity` is validated as a safe integer and must not exceed the summed egg-unit lots.
- No path was found that creates an egg lot in `dozen` units, so the conversion is symmetric.

## Outlet parity notes

- Live, cull, auction, processor and process outlets all call the shared gate. Auction and `send_to_processing` intentionally differ on broiler maturity (`allowImmatureLiveSale` and processor weight bounds respectively).
- `sell_product` additionally checks the lot's lineage withdrawal and the persisted lot hold; the process outlet creates a new lot and does not read it.
- The one material parity failure is valuation (CHK-03), not gate coverage.

## Source-derived valuation comparison (not runtime evidence)

One broiler at 3.5 kg live, grade A, standard transport, no welfare discount:

| Outlet | Quantity | Payable (approx.) |
|---|---|---|
| `process_livestock` -> `sell_product meat-chicken` | 3.5 kg = 7.716 lb meat | 7.716 x 130c = 1,003c |
| `send_to_processing` (broiler) | 7.716 lb live x 72% dressing | 7.716 x 0.72 x 130c = 722c |

The processor path also carries capacity, welfare acceptance, transport shrink and standing terms; the process path carries none.

## Findings touching this stage

- **CHK-03 (High)** - on-farm processing over-values meat relative to the processor outlet.
- **CHK-08 (Medium)** - egg-sale hint names `manage_livestock action=sell`.
- **CHK-05 (High, evidence)** - no fixed-seed poultry-only sale margin was run.
