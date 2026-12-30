# 8. Harvest timing: right, too early, too late

## Scope

Jul 25–Aug 15 harvest window, typical 10–15% moisture, ideal 8–9%, safe 8–10%, 50 lb/bu, 13% severe gate, `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`, `shatterLossFactor`, `lodgingLossFactor`, and observable drydown.

## Run identity

Seed `1`, ruleset `standard`, 40-acre `F-001`, 365 days. Source-verified only.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Harvest window | `harvest_field` | `*` | `harvest-gates.ts#harvestWindowBlock`; **canola not enforced** (allow-list dry_bean/sugar_beet) | catalog window in `get_crop_guide` | no `OUTSIDE_HARVEST_WINDOW` for canola | source-verified (CAN-A05) |
| Maturity gate | `harvest_field` | `*` | `crop-completion-harvest.ts` requires `stage === 'mature'` | `stand.stage` | refusal before maturity | source-verified |
| Moisture estimate | `get_field_harvest_outlook` | read-only | `crop-completion.ts#estimateHarvestMoisture` (oilseed profile; field drydown/rewet); `observer` harvestExplain | `lot.moisturePct`; `get_field_status.explain.qualitySplit` | moisture grade/dock | source-verified |
| Drydown helper | preview | read-only | `harvest.ts#drydownMoisture` via `moistureSettlementPreview`; `harvest-moisture.ts#estimateFieldHarvestMoisturePct` | `projectedMoisturePctAfterDrydown` | preview only | source-verified |
| Moisture loss | harvest completion | automatic | `harvest-moisture.ts#moistureCoupledHarvestLossPct` (+0.4/pt above safe, 0.3/delayed day) | `harvestLossPct` → quantity | bushel loss | source-verified |
| Moisture discount | `sell_spot` / elevator quote | `E` | `harvest.ts#moistureDiscountCents` preview; `elevator.ts#buildSettlementTicket` discounts/shrink | lot moisture; ticket lines | cash | source-verified |
| Shatter | agronomy/alert/harvest | automatic | `crop-quality.ts#canolaShatterPct` (0.9/day + 0.4/wet night, cap 25%); generic `timing-curves.ts#shatterLossFactor` | `get_field_status` shatter alert; lot quantity/grade | quantity + US No. 2 ceiling at ≥20% | source-verified |
| Lodging | agronomy tick | automatic | advisory `timing-curves.ts#lodgingLossFactor` (no caller); live `yield.ts#lodgingStressFactor` | `qualityHistory` | yield | source-verified |
| Drydown forecast | `get_field_harvest_outlook` | read-only | `quotes.ts` calibrated moisture for the next 7 days | `rows[].moisturePct` | n/a | source-verified |
| 50 lb/bu | units / grade | library | `BUSHEL_WEIGHT_POUNDS.canola = 50`; `grainTestWeightBand('canola')` | lot test weight; grade | grade | source-verified |
| 13% severe gate | `sell_spot`/`settle_elevator` | `E` | `elevator.ts#assertLotSaleable` → reject with `enablingTool: manage_storage`, `action: dry_batch`; `settledLotPriceCents` samples above severe | lot moisture | no cash above gate | source-verified |

## Trace

A mature canola stand is harvested through `harvest_field`; the completion estimates field moisture from maturity moisture and the seeded weather/drydown, applies moisture-coupled field loss and canola pod shatter, and mints a lot with the 50 lb/bu test weight band. The agent can inspect the 7-day `get_field_harvest_outlook` drydown forecast before booking. A lot above 13% is rejected at every grain outlet (no cash), and accepted wet lots pay drying fee/scale shrink and a per-point moisture discount. `lodgingLossFactor` is advisory only; the live lodging path is `lodgingStressFactor`.

## Findings

- CAN-A05 (Medium): the catalog Jul 25–Aug 15 window is not enforced for canola; a mature stand can be cut outside it.
- CAN-A07 (Low): catalog-less fallback price differs, affecting the quoted value of the lot.

## Verdict

**Partially functional.** Moisture, shatter, drydown forecast, test weight and the severe-moisture gate are source-wired; the catalog harvest window is not enforced for canola. No runtime probe.
