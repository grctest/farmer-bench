# Gate 8 — Valued and refused correctly

**Gate verdict: Partial.** Every outlet shares `effectiveGradeForLot` and `settledLotPriceCents`, so a sample lot earns less everywhere; but no alfalfa-specific hard refusal exists, and the wet-bale refusal is enforced only on `sell_forage`, not on the `sell_spot` path that can also move a hay lot.

## Trace tuple

| Element | Trace |
|---|---|
| Public tool/action and schema | `sell_forage` (markets, order 51.9); `sell_spot`; `settle_specialty_contract`; direct channels (`marketChannelsToolEntries`) |
| Registration/availability predicate | M/A/E; no prerequisite domain |
| Handler | `marketsToolEntries` `sell_forage` invoke (`markets.ts:700-...`); `markets-tool-sell-spot.ts`; `markets-specialty.ts:807` |
| Engine mutation | Inventory decrement, lot depletion, contract settlement, specialty contract status |
| Scheduler/Night caller | Sale is tool-side; Night handles storage/co-storage risk and contract settlement |
| Persisted state | Inventory lot quantity/value, `forage.lots[].depleted`, `scheduled`/contract rows, ledger |
| Observation/alert | Saleable-lot slices; `namedDeadlines` for specialty delivery dates |
| Recovery action | Drying (grain only), feed diversion, disposal |
| Buyer/disposal gate | `forageLotSaleBlockReason` (wet bale); `settledLotPriceCents` (`saleRefusal`, `cropQualityRefusal`, `contractSaleMode`); `specialtyIdentityGates`; `contaminationDowngrade` |
| Ledger/NAV settlement | `cash` / `crop_sales` posting; inventory debit |
| Exact source symbols | `src/farmbench/engine/forage.ts#forageLotSaleBlockReason`, `#haySiloHeatingRisk`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/crop-quality.ts#cropQualityRefusal`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` |
| Evidence class | source-verified |

## Outlet consistency

| Outlet | Grade truth | Wet/moisture refusal | Notes |
|---|---|---|---|
| `sell_forage` (hay/silage) | `effectiveGradeForLot(lot)` → `GRADE_DISCOUNTS` | `WET_BALING_COMBUSTION_RISK` when `haySiloHeatingRisk` (>20% moisture and >24 h holding at 25 °C) | The `>=22%` and `unsaleable` branches are unreachable (baling refuses ≥22 first) |
| `sell_spot` (elevator) | Same `settledLotPriceCents`; severe-moisture sampling only when `elevatorLot` (unit `bu` or oilseed lb) | **No wet-bale gate**; a `kg` hay lot is not an `elevatorLot`, so no moisture rejection | This is a gate inconsistency for hay lots |
| Direct channels (`direct_csa`, `food_hub`) | Same settlement helper downstream | Unit gate only when the channel declares a unit; alfalfa has none, so `expectedUnit` is `undefined` and any lot unit passes (`market-channels.ts:594-607`) | A `t`-unit lot can be booked where the channel implies bushels |
| Specialty `premium_alfalfa` | `specialtyIdentityGates` + `contractSettlementCents` | Programme documents (moisture certificate 14–16%, grade certificate US No. 1) | US No. 2/sample forfeits the premium; `contaminationDowngrade` appends `_downgraded`, which prices at the 5% default haircut |

## Price ladder (committed-artifact)

`GRADE_DISCOUNTS`: `US No. 1` 0, `US No. 2` 0.02, `sample` 0.15, default unknown 0.05.

- A sample bale: 15% haircut at every outlet that reads the grade.
- A US No. 2 bale: 2%.
- `contaminationDowngrade` grade (`US No. 1_downgraded`) is not in the table → 5% default, which is *worse* than US No. 2 but *better* than sample. The programme's stated "forfeits the premium" is honoured, but the downgraded label prices between No. 2 and sample, not at the commodity floor described in the programme text.

## Notes

- No caller label can upgrade a grade: the bale grade is capped by `applyBaleGradeCap`/`baleMustinessGradeCap` at mint, and `effectiveGradeForLot` only caps further.
- `premium_alfalfa` is registered in `SPECIALTY_PROGRAMME_TERMS` with `approvedSkuIds: []` and no `allowedCropIds`, so `specialtyProgrammeAcceptsCrop` returns true for alfalfa (`specialty-contracts.ts:1132-1140`).
