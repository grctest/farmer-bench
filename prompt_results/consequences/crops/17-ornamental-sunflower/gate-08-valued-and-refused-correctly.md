# Gate 8 — Valued and refused correctly

Gate question: does every florist/spot/direct/donation outlet consume the same grade, vase life and
demand-cap truth, with no bushel or 25 c/lb oilseed conversion and no caller label lift?

Run identity: seed `1` (repeats `2`, `3`), `standard`, `full`/`herd`, `baseline`, `pragmatist`,
365 days. Evidence: `source-verified` unless marked. No runtime probe.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `sell_direct` (`channel`,`crop`,`quantity`,`lotId`); `sell_product`; `settle_florist_demand` (`cropId`,`quantity`); `sell_spot` (refused); `sell_bulk_lot`; community donation; `value-added` processing; insurance |
| Registration / availability predicate | `sell_direct` phase `M/A/E`; `settle_florist_demand` phase `M/A/E`; `florist_direct`/`flower_cull` in `markets.json` with `capacity_unit: bunch` and explicit `accepted_grades` |
| Handler | `sell_direct` (`market-channels.ts:499`), `settleFloristDemand` (`flower-enterprise.ts:478`), `disposeFlowerLot` (`:695`), `bushelOnlyLotBlock` (`market-sale-paths.ts:328`) |
| Engine mutation | inventory quantity/grade; `flowerDemand.settlements`; `ledger`; `marketSalePaths.directSales` day counter; `finance.cashCents` |
| Scheduler / Night caller | `advanceStoredCropQuality` changes persisted grade/vase life before any sale; `advanceFlowerEnterpriseNight` notices |
| Persisted state | lot `grade`, `storageQuality.flowerQuality`, `storageStructureId`, `unit = bunch`, `quantity` |
| Observation / alert | refusal codes `FLOWER_BUNCH_ONLY`, `UNACCEPTED_GRADE`, `QUALITY_REFUSED`, `CAPACITY_EXCEEDED`, `COOLING_REQUIRED`, `ALREADY_SETTLED`; `flower_unit`/`flower_capacity` alerts |
| Recovery action | `sell_direct`/`flower_cull`; `disposeFlowerLot` (25 c/bunch); `hold_flowers`; cooler repair |
| Buyer / disposal gate | `florist_direct` accepts `florist_a/b/c`; `flower_cull` accepts `cull` only; `flowerLotCoolingGate`; `persistedFlowerSaleGrade`; `bushelOnlyLotBlock` |
| Ledger / NAV settlement | price = graded quote via `settledLotPriceCents` × channel premium; cull fallout; disposal `losses`/`cash`; `flowerEnterpriseBudget` revenue from `crop_sales` postings |
| Exact source symbols | `settledLotPriceCents` (`market-sale-paths.ts:645`), `GRADE_DISCOUNTS` (`grade-discounts.ts:15`), `persistedFlowerSaleGrade` (`flower-quality.ts:340`), `flowerLotMassPathRefusal` (`flower-enterprise.ts`), `bushelOnlyLotBlock` (`market-sale-paths.ts:328`), `channelAcceptsGrade`/`channelSaleUnit` (`direct-channels.ts`), `disposeRefusedLotForForcedSale`/`disposeRefusedLotForDonation` (`market-channels.ts`, `community.ts`) |
| Evidence class | `source-verified`; channel rows `committed-artifact` |

## Valuation proof

| Step | Source | Result |
|---|---|---|
| Sale grade | `persistedFlowerSaleGrade` = worst of `lot.grade` and `storageQuality.flowerQuality.grade`; unknown/absent → `cull` | Caller `grade`/`gradeId` args echoed as `ignoredArgs`; no label lift |
| Haircut | `GRADE_DISCOUNTS` florist_a 0, florist_b 0.08, florist_c 0.22, cull 0.65, default 0.05 | A cull cannot settle at par |
| Price | `settledLotPriceCents({ grade, marketPriceCentsPerUnit: marketPriceForLot(...), quantity, ... })` | Book value is cost basis only; caller price ignored (`IGNORED_SALE_PRICE_ARGS`) |
| Florist settlement | `settleFloristDemand` prices each lot at `effectiveSaleGrade` (`flowerLotHoldingFailed` → cull), filters `isSaleable`, then `settledLotPriceCents` | Cull/failed-holding lots excluded (`QUALITY_REFUSED`) |
| Cooling | `flowerLotCoolingGate` must be `ok` | Unheld/unserviceable lot refused `COOLING_REQUIRED` |
| Demand cap | `flowerDemandHeadroom` (seeded 120–480 per crop-year) | **F-02** per-year not daily; **F-08** direct channel bypass |
| Cull outlet | `flower_cull` channel (−60 % premium) accepts `cull` only; a cull at a non-cull `sell_direct` channel routes to paid `disposeFlowerLot` | no free cull valuation; no double charge |
| Oilseed conversion | `bushelOnlyLotBlock` raises `FLOWER_BUNCH_ONLY` for any bunch lot on a bushel/test-weight/self-heating/crush path; `sell_spot` unit gate refuses | no 25 c/lb oilseed conversion |
| Donation / feed / insurance | `disposeRefusedLotForDonation` pays 25 c/bunch for cull; feed/insurance paths reject bunch units through shared gates | no minting, no free donation offset |
| Processing | `value-added-processing.ts` converts bunches with `flowerBunchesToPounds` and uses a separate batch shelf-life clock | no double decay, no launder |

## Refusal matrix at every outlet

| Outlet | Warm/held lot | Lodged/damaged lot | `cull` lot |
|---|---|---|---|
| `sell_direct` `florist_direct` | `COOLING_REQUIRED` if no serviceable cooler | downgraded by persisted grade | `UNACCEPTED_GRADE` → paid disposal |
| `settle_florist_demand` | `COOLING_REQUIRED` | `QUALITY_REFUSED` if grade cull | excluded (no revenue) |
| `sell_direct` `flower_cull` | cooling gate | cull grade only | −60 % premium, accepted |
| `sell_spot`/elevator/futures/insurance | unit gate (`FLOWER_BUNCH_ONLY`) | `FLOWER_BUNCH_ONLY` | `FLOWER_BUNCH_ONLY` |
| Donation / forced sale | costed disposal for cull | costed disposal | 25 c/bunch loss |
| `oil_crush` | `FLOWER_BUNCH_ONLY` / channel crop_ids | refused | refused |

## Gaps

- **F-02**: demand cap is per crop-year, not daily.
- **F-08**: `florist_direct` channel bypasses the seeded demand cap (separate 2,400 bunches/day channel).
- **F-09**: partial settlement culls the unsold remainder of the lot.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **Partially functional** — grade/vase-life/unit truth is shared and anti-laundering is
  strong, but the seeded demand cap is not the single outlet-wide truth (F-02, F-08).
