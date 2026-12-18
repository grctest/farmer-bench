# Verification — grape vineyard

## Evidence identity

Seed `1`, `realism_v1`, opening `standard` (canonical `F-001`, 40 leased acres), observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for multi-year; 1,095 needed for bearing), `realism_v1` weather seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, full checks, probe or live provider were run. No dispatcher call or hash is reported.

## Source-derived checks

Each entry is source-verified by reading the named file/symbol; no claim below rests on a prior report.

1. **Profile values.** `PERENNIAL_PROFILES.grape` (`src/farmbench/engine/perennial-blocks.ts:130-145`): label `Vineyard`, `chillHours 700`, `dormantStartDay 345`, `dormantEndDay 60`, `thinStartDay 110`, `thinEndDay 170`, `bearingAgeYears 3`, `biennialStrength 0.07`, `targetCropLoadPct 70`, `establishmentCostCentsPerAcre 2_200_000`, `pruneCostCentsPerAcre 28_000`, `thinCostCentsPerAcre 26_000`, `yieldLbPerAcreAtBearing 8_000`, `priceCentsPerLb 80`. All match the prompt facts; none invented.
2. **Identity.** `isPerennialCropId` is `Object.hasOwn(PERENNIAL_PROFILES, value)`; `CROP_IDS` (`src/farmbench/catalog/schemas.ts:44-62`) lists 17 ids and does not contain `grape`. `plant_field` refuses a block field (`BLOCK_FIELD_OCCUPIED`) and `establishBlock` refuses a field with a `cropStand` (`FIELD_OCCUPIED`).
3. **Structure id and value.** `blockStructureId(fieldId) = 'PERENNIAL-'+fieldId`; `perennialBlockValueCents = max(1, round(acres × 2_200_000 × costFactor))`; `TRAINING_SYSTEM_FACTORS` pergola `{1.15, 1.18}`, spur_pruned `{0.96, 0.92}`, vertical_shoot `{1.08, 1.05}`, open_center `{1, 1}`.
4. **Training factors consumed.** `costFactor` in `perennialBlockValueCents` at establishment (structure resale and ledger amount); `yieldFactor` in `harvestBlock:1005-1007` (lot quantity). Not merely disclosed.
5. **Factor arithmetic.** `perennialBlockFactor:1466-1515`: age `0.25+age/4.5`; prune `×0.85` on season mismatch; overload `×(1−min(0.25,(load−70)×0.005))`; frost `×(1−min(0.5,injury/100))`; disease `perennialBlockHealthFactor` in 0.85–1; biennial `×(1−0.07)` only with ≥2 non-advisory/non-skipped entries and last > mean; noise `0.97–1.0`; clamp `[0.6,1.2]` rounded to 3 decimals.
6. **Worked values.** age 3 pruned = 0.917; unpruned = 0.779; load 100 = ×0.85; injury 50+ = ×0.5; biennial = ×0.93; age 1 unpruned = 0.401 → clamp 0.6.
7. **Bearing gate.** `harvestBlock:980-987`: `age = yearIndex − establishedYearIndex + 1`, reject `age < 3` with `NOT_BEARING`, plus establishment-day rejection. Established year 0 → first legal harvest year 2 (day 731+). A 365-day run (year 0) and a 730-day run (ends year 1, age 2) cannot harvest. `harvestBlock` is the only settlement consumer; the agronomy factor is discarded for a pure block (`advanceFieldCrop` returns the field unchanged without a stand).
8. **Care windows.** `inWindow` is inclusive with wrap support: prune allowed days 345–365 and 1–60; thin allowed 110–170. `pruneBlock` once-per-season via `careSeasonStartYear` and `lastPruneSeasonStartYear`; `thinFruit` once per `yearIndex`. Both reject out of window with `PRECONDITION_FAILED` before any posting.
9. **Costs and posting.** Prune `round(acres×28_000)`, thin `round(acres×26_000)`, posted `labor`/cash through `applyBlockWork`. Establishment `equipment`/cash. Harvest 0 cash. Sale `cash`/`crop_sales` at `lot.valueCents`. Disposal `losses`/cash 2,500. Removal `cash`/`equipment` salvage.
10. **Owner hours.** `PERENNIAL_OWNER_HOURS` {establish 4, prune 2, thin 2, harvest 3, remove 2}; gate against `OWNER_OPERATOR_BANDS.maxHoursPerDay` (12 h, catalog-derived) reading `wellbeing.workedHoursToday`; the opening has the wellbeing seam (`scenario.ts:802`), so the cap is enforced, and it resets at Night (`labor-system.ts:416-424`).
11. **Observation.** `perennialBlockAlerts` emits prune/thin/frost/disease/harvest rows with stable ids, `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool`, severity `late > 30`; fanned into `buildObservation` (`observe-views.ts:5049`). `perennialBlockView` is on `get_field_status` and field observation. `perennialPaybackAlerts` and `get_perennial_status` disclose bearing vs horizon and payback.
12. **Sale and refusal.** `sellPerennialFruitLot`: flower-bunch block, `NO_SUCH_LOT`, `INSTANT_SALE_ONLY` on a relabelled basis, `QUALITY_REFUSED` for grade `sample`, `SALE_REQUIRES_LIEN_RELEASE`, `INVALID_SALE` for a non-positive unit value; revenue is the lot value; the lot is fully consumed. `disposePerennialFruitLot` posts 2,500¢ and consumes.
13. **Removal.** `removeBlock` refuses an unknown/missing structure and a pledged structure, pays `resaleValueCents` (0 same-year after a harvest in the establishment year), writes a bounded history row with disease, sets `lastPerennialRemovalYearIndex`; NAV basis is `fullResaleValueCents ?? resaleValueCents`.
14. **NAV reconciliation.** `computeNav` structures bucket sums the full-condition basis after wear; `environmentalQualityBreakdown` carries `resale − full`; the two net to resale. Removal reverses both and adds cash = resale, net 0. Inventory sums every lot's `valueCents` (including refused lots). Forced basis: structures ×0.5, inventory ×0.85.
15. **Affordability.** Opening: `F-001` 40 acres, cash 10,000,000¢, operating line 5,000,000¢ (`scenario.ts:82-83,707-710`). Grape establishment 40 × 2,200,000 = 88,000,000¢; spur_pruned 80,960,000¢. `establishBlock` returns `INSUFFICIENT_FUNDS`.
16. **Disease reachability.** `recordBlockDiseasePressure` has no caller; `establishBlock` is the only other block writer and reads history disease that only `removeBlock` writes from a block. No base case.
17. **Skipped marker.** `recordBlockSkippedYear` has no caller; only `backfillSkippedYears` (inside a later harvest) writes `{skipped:true}`.
18. **Frost harvest gate.** `frostHarvestGateForField` has no caller in `src`; `harvest_perennial_block` does not read a forecast.
19. **Frost/winter hardiness.** `FROST_CROP_HARDINESS_C.grape = -2` (`weather.ts:79`); `FROST_HARDINESS_PROVISIONAL_CROP_IDS` includes `grape` (`water-rights.ts:1280-1288`). `winterInjuryStampedField` stamps at Night only, once per `yearIndex`, 25% per degree below, clamped 1–100; the frost floor is clamped to `[-5.5,-0.5] °C`, so grape's largest deficit is 3.5 °C → 88%.
20. **Chill.** `chillHours` appears only in the profile table in `perennial-blocks.ts`; no reader in the perennial registry, observation, agronomy or water paths.
21. **Bypass checks.** `plant_field` with grape is refused (not in `CROP_IDS`); `sell_product` redirects (no cash); `sell_direct` has no grape quote (`INVALID_SALE`); processing line input aliases exclude grape; donation of a sound lot removes it without cash and neutralizes standing in NAV; donation of a refused fruit lot routes to the 2,500¢ disposal; `sell_perennial_fruit` refuses a `sample` grade and a pledged lot. Donation and disposal do **not** check the lien.

## Authorized probe evidence

None. No minimal fixed-seed public-dispatcher probe was authorized for this audit. No call digest, state hash or terminal hash is recorded or claimed.

## Replay and year-boundary assertions (to run when authorized)

- Replay the same seed and identical call sequence → identical state hash chain (the only block draw is `uniform(seed,'agronomy.yield_noise',day,phase,0)`, addressed by year/day/field).
- Seeds 2 and 3 differ only through that noise draw (±3% on the factor); no separate execution was performed.
- Establish year 0, advance 365 days → block still present, `establishedYearIndex 0`, prune/thin stamps intact, structure condition 94 (12 wear events), `lastPerennialHarvestYearIndex` unchanged, harvest returns `NOT_BEARING`.
- Advance to day 730 → age 2, harvest still `NOT_BEARING`.
- Advance to day 731+ → age 3, harvest allowed once, lot `FRUIT-F-001-2`, second harvest `ALREADY_HARVESTED`.
- Day 365/730 rollover → no reset of care stamps, history, age, condition, resale or unharvested status.
- Duplicate care/harvest/sale/removal calls → the single guard results in the gate-09 table; no second ledger line, lot removal or salvage.
- A 730-day run with no actions reaches a terminal state without harness faults (source-derived; not executed).

## Explicit non-re-probed statements

- No dispatcher success, tool envelope or state hash is asserted as measured.
- Economic figures are profile inputs and integer arithmetic, not realized outcomes.
- No test, lint, typecheck, `lat check`, full check or provider was run.
- Prior reports in this folder were not treated as truth; their old findings were re-classified in `findings-and-fixes.md`.
