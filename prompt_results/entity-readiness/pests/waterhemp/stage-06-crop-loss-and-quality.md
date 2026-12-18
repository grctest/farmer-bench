# Stage 6 — Crop loss and quality (`waterhemp`)

**Verdict: partially functional.** Gates: **E** pass, **R** pass, **X** pass, **F** pass (yield/grade really fall), **O** pass, **S** **partial** (**WH-01**), **P** n/a.
Evidence class: **source-verified**; no runtime probe (no severe-outbreak magnitude is claimed as measured).

## Evidence matrix

| # | Material claim | Evidence class | Exact source symbol |
|---|---|---|---|
| 6.1 | The persisted daily quality product folds pest pressure into `stand.cumulativeQuality` and harvest biological yield derives from `yieldPotential × cumulativeQuality` | source-verified | `agronomy.ts:1996–2033` (`pestQuality: pestQ`); `lat.md/crops.md:58`; `crop-completion-harvest.ts#harvestToInventory` call at 1407+ |
| 6.2 | `pestQualityFloor(profile, outbreak)` uses the profile's 0.30 max loss and adds 0.25 under `pest_outbreak`, so an untreated outbreak lowers the quality floor | source-verified | `pests.ts#pestQualityFloor` (287–293); `agronomy.ts:1702–1706` |
| 6.3 | Seedbank adds a `0.2 × seedbank` penalty; beneficials/wildlife/disease are trailing multipliers on the same quality | source-verified | `agronomy.ts#fieldPestQuality` (1059–1107) |
| 6.4 | Harvest grade uses settled moisture/test weight and quality overlay, so a lower cumulative quality can lower test weight/grade and bushels | source-verified | `crop-completion-harvest.ts:1381–1388`, `harvestGrade` path in `lat.md/crops.md:82`; `crop-quality.ts#harvestQualityOverlay` |
| 6.5 | Lot value factor includes `diseaseFactor × … × pestValueFactor`, but `pestValueFactor` for a weed is gated on `diseasePressure > 0` | source-verified | `crop-completion-harvest.ts:1367–1379`, `1358–1366` → **WH-01** |
| 6.6 | Every sale outlet consumes the persisted lot value/grade rather than caller labels | source-verified | `lat.md/enterprise-economics.md#Chains and sale paths` (`market-sale-paths.ts#settledLotPriceCents`), `lat.md/compliance-trade.md#Shared outlet refusals` |

## Complete trace

- **Public tool/action and schema**: `harvest_field` (`field_work`, M/A/E) creates the completion order; `sell_spot`/`settle_elevator`/`sell_direct` consume the lot. [source-verified]
- **Registration and availability predicate**: `harvest_field` at `field-work.ts:646`; sale tools in `markets`/`logistics` groups (see `lat.md/tool-catalog.md:76–82`). [source-verified]
- **Handler**: `crop-completion-harvest.ts#applyHarvestCompletion` resolves `settlementProfile` (1348–1357), computes `pestValueFactor` (1358–1366), `settledValueFactor` (1367–1379), `pestEconomics` (1389–1398), then mints the lot at 1407+. [source-verified]
- **Engine mutation**: harvested quantity and `valueCents` are written to the lot (`Math.round(crop.base_price.amount_cents × settledValueFactor)` at 1467); harvest summary upsert persists the crop-year row. [source-verified]
- **Scheduler/Night caller**: completion is bound through `activate_work_order`/scheduler; `tick.ts#runTick` runs `agronomy` before `markets`/`scoring`. [source-verified]
- **Persisted state and invariants**: lot quantity/value/grade persisted; `assertHarvestSummaryState` validates the harvest row from `assertStateInvariants`. [source-verified]
- **Observation/alert**: `observe-views.ts#harvestExplainView` publishes `yieldLimiters` (advisory degree-day bands marked `advisoryOnly:true`), `qualitySplit`, `pollinationPct`; waterhemp is not in the advisory band list (3289–3311). [source-verified]
- **Ledger/NAV settlement**: `settledLotPriceCents` is the payable price authority (lower of booked value and quote); growing-crop NAV reads the same cumulative quality via `crop-valuation.ts#growingCropValueCents`. [source-verified]

## Severity of the loss defect

- A severe waterhemp outbreak **does** visibly reduce bushels/grade through `cumulativeQuality` (6.1–6.4), so the pest is consequential. [source-verified]
- What fails is the *second*, profile-priced settlement layer: `pestSettledValueFactor`/`pestSettlementEconomics` is fed a disease scalar and therefore never books waterhemp's published 30% loss band / 0.85 efficacy at harvest. [source-verified]
- No runtime-probed claim is made about how many bushels a given seed loses; economic magnitude is unmeasured (stage 11).

Fix and regression scenarios: `findings-and-fixes.md#WH-01`.
