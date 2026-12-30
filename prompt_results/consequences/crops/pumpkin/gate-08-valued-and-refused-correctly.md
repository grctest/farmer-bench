# Gate 8 — Valued and refused correctly

Verdict: **Partially functional**.

Specialty and direct outlets all read `settledLotPriceCents` and `GRADE_DISCOUNTS`, so a persisted `chilled` (0.25), `rotted` (0.40), `immature` (0.20), `B` (0.10) or `C` (0.28) grade is priced down, and an unsound grade is refused by `lotGradeHoldQuarantineBlock`. Three defects remain: the `fresh_pumpkin` premium is not grade-gated, a refused/rotted lot can be re-graded through `process_harvest_lot`, and bruise maps to inconsistent ladders across outlets.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_direct` (channel buyer, `outlet`), `sell_spot`, `settle_specialty` (`sell_specialty` action in `markets-specialty`), `donate`, `dispose_refused_lot`. |
| Handler | `specialtyMarketToolEntries` → `settledLotPriceCents`; `market-channels.ts` → `assessCropSale`; `lotQualityPricingInputs`. |
| Engine mutation | Inventory consumption; refusal returns 0 with `refusal` + `disposal`. |
| Scheduler / Night caller | Sale is interactive; holding/grade decay runs at Night. |
| Persisted state | `inventory[].grade`, `bruisePct`, `storageQuality`, `refusalReason`, `market.contracts`, `signedSpecialtyContracts`. |
| Observation / alert | Refusal data with `code` and `enablingTool`; `get_storage_status` and `get_inventory` expose grade/storage truth. |
| Recovery action | Donation (sound lot), paid disposal, re-cool, sort (but sorting can launder, F-01). |
| Buyer / disposal gate | `lotGradeHoldQuarantineBlock` (unsound grades, `refusalReason`, residue hold, quarantine); `contractSaleMode` (pumpkin strict `no_contract`); `postharvestProduceGrade` for graded lots. |
| Ledger / NAV settlement | Cash/crop_sales once per settled lot (`settledLotIds`); disposal posts a loss; NAV falls with inventory. |
| Source symbols and evidence class | `engine/grade-discounts.ts#GRADE_DISCOUNTS`; `engine/market-sale-paths.ts#settledLotPriceCents`, `#lotQualityPricingInputs`; `engine/crop-quality.ts#cropQualityRefusal`; `engine/postharvest.ts#postharvestProduceGrade`; `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`fresh_pumpkin`), `#specialtyIdentityGates`; `tools/registry/markets-specialty.ts` (source-verified). |

## Outlet matrix (source-derived)

| Outlet | Pumpkin listed? | Grade gate | Contract gate |
|---|---|---|---|
| `processor` | No channel in `markets.json`; `processor` is a potato/livestock outlet | none for pumpkin | — |
| `food_hub` | Yes (`markets.json`) | none (no pumpkin outlet matrix); grade discount only | `no_contract` refusal without a signed buyer; requires `local_csa` certification |
| `direct_csa` | Yes | none; grade discount only | `no_contract` refusal without a signed buyer |
| `sell_spot` / `sell_direct` | `direct_local`/`direct_csa` list pumpkin | grade discount | `no_contract` (strict) unless a signed contract exists |

## Refusal/valuation defects

- `fresh_pumpkin` (`specialty-contracts.ts`) requires `cool_holding_log`, `hand_harvest_labour_record`, `grade_certificate`, but `specialtyIdentityGates` has no gate for any of them; the premium (1 c/lb) is added via `identityPreservedSettlementCents` with `passedSpec=true` for a chilled/immature/rotted lot (F-02).
- `process_harvest_lot` re-prices a rotted/chilled lot from its storage loss into `B`/`C`/`chilled` and drops `refusalReason` and `storageQuality` (F-01).
- Harvest bruise (`bruisePct`) is mapped at settlement to the grain ladder (`US No. 2` at ≥10, `sample` at ≥25) while `postharvestProduceGrade` maps the same bruise to produce `B` (0.10) / `C` (0.25). A 10% bruised lot sells at 98% direct but 90% after processing (F-05).
- `marketPriceUnit('pumpkin')` is `bu` while the lot is `lb`, so `marketPriceForLot` returns 0 and unit checks fail (F-13).

**Verdict: Partially functional.**
