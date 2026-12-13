# Findings and fixes - soybean

Severity-ranked. All evidence is **source-verified** unless stated; runtime is
**not re-probed**. Counts: Critical 0 - High 2 - Medium 3 - Low 1.

## Resolved since prior audit

Prior audits under `prompt_results/consequences/crops/soybean` are historical
leads only. Re-adjudicated against current source:

| Prior id | Status | Current evidence |
|---|---|---|
| NEW-01 zoned harvest bypasses settlement (Critical) | **Resolved in substance** | `crop-zone-commit.ts` now settles moisture-coupled loss, combine loss/cracked grain, disease (wheat/barley), sprout (wheat), nutrient export, straw, contract factor and the legume credit with a no-stack guard (:633-641). Residual: soybean calibrated shatter and bee hazard are still absent (SB-M3). |
| S-01 unharvested carryover never priced (High) | Still open, broadened | `UNHARVESTED_HISTORY_MARKERS` is still only pumpkin/dry_bean (`field-history.ts` :710-714); `withPlantingHistoryQuality` still has no production caller, so no row with `yieldPerAcre === undefined` is ever written and the marker path cannot fire for any crop (SB-H2). |
| S-02 no harvest-window gate (Medium) | Still open | `registry-work-order-harvest.ts` :324-360 still gates only dry_bean, sugar_beet or year_offset >= 1; soybean's catalog window is a warning (:627) and the zoned path returns earlier (:262). (SB-H1) |
| S-03 early planting unpriced (Medium) | Still open | `timing-curves.ts#calibratedPlantingYieldFactor` (:433-450) accumulates only `lateTiers`; `PLANTING_SLOPES.soybean.lossPerDayEarly` is not read for calibrated crops. Not re-ranked this pass; keep as prior Medium. |
| S-04 rotation credit is not a ledger entry (Low) | Still open by design | The 40 lb/ac credit is a soil-pool mutation (`crop-completion-harvest.ts` :617-641), visible later through yield/NAV, not a cash ledger line. Documented, not a defect. |
| S-05 skipping harvest avoids rotation pressure (Medium) | Still open | Same root cause as SB-H2/SB-M1. |
| S-06 pollination seam breadth unproven (Low) | Still open, needs runtime | Mapping and factor are live (`bees.ts` :640, :700); the end-to-end yield effect was not re-probed. |

---

## SB-H1 - Harvest window is advisory for soybean (High)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` dated-window gate :324-360; `#createZonedHarvestWorkOrder` returns at :262 before any window check; `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` :265-289, called at :627.
- **Caller chain:** `harvest_field` -> `createHarvestWorkOrder` -> (zones ? zoned path : whole-field). Soybean is `date_range`, `year_offset: 0`, and not dry_bean/sugar_beet, so `outside` is never evaluated; the only signal is the warning appended after a successful booking.
- **Persisted before/after:** before - mature soybean stand day 230; after - harvest order accepted at day 230 (before Sep 25) or day 330 (after Nov 15); stand cleared and lot created on completion.
- **Ledger/NAV effect:** a too-early/too-late cut settles at the same moisture/shatter formulas as an in-window cut; the window itself carries no price. Late cuts do accrue shatter/wet loss, so the economic gap is the missing refusal/deadline, not a total absence of loss.
- **Severity:** High (the prompt's "no harvest" / "past Nov 15" omission has no gate and no deadline alert).
- **Exact fix:** make the dated-window gate catalog-driven for every `harvest.kind === 'date_range'` crop (or explicitly add `soybean`), sharing one helper with the zoned path; emit a `harvest_window` deadline observation with `enablingTool: 'harvest_field'` before Nov 15.
- **Positive regression:** book `harvest_field` on a mature soybean stand on Sep 24 -> `OUTSIDE_HARVEST_WINDOW` (zoned and whole-field). **Negative regression:** Oct 1 -> accepted with no window warning.

## SB-H2 - Unharvested soybean is invisible to carryover, rotation and alerts (High)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` :710-714, `#hasUnharvestedHistoryMarker` :728-740, `#unharvestedCarryoverFitnessFactor` :766-798, `#withPlantingHistoryQuality` :685 (no production caller); `src/farmbench/engine/crop-completion.ts` :819 (factor applied at planting); `src/farmbench/engine/observe-alerts.ts` :1092-1105 (non-pumpkin marker mapped to dry_bean).
- **Caller chain:** `plant_field` completion -> `applyPlantCompletion` -> `unharvestedCarryoverFitnessFactor(field.fieldHistory, crop.id, yearIndex)`. History rows are written at harvest (`crop-completion-harvest.ts#applyHarvestFieldChanges`), so a skipped soybean year leaves no row.
- **Persisted before/after:** before - soybean stand year 1; after rollover - same stand still on the field, `fieldHistory` unchanged. Next planting fitness factor = 1. No unharvested alert. The stand blocks planting until terminated.
- **Ledger/NAV effect:** no N credit and no lot (no phantom value), but also no pathogen/residue haircut; the skipped year is economically cheaper than it should be.
- **Severity:** High.
- **Exact fix:** write a yield-less planting history row when a stand is created (call `withPlantingHistoryQuality` from plant completion) and make the marker generic for any crop with a yield-less prior row, or add `soybean` to `UNHARVESTED_HISTORY_MARKERS`; fix the alert to use `unharvestedHistoryMarkerForCrop`.
- **Positive regression:** plant soybean, skip harvest, cross day 365, plant corn/soybean -> fitness <= 0.94 and the alert names soybean. **Negative regression:** harvested soybean -> no unharvested haircut (only the continuous-soybean penalty).

## SB-M1 - Termination erases a standing soybean failure for free (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/crop-completion.ts` `terminate_crop` :1721-1732; registration `tools/registry-work-orders.ts` :328, :2475.
- **Caller chain:** `terminate_crop` tool -> crop completion -> deletes `cropStand`.
- **Persisted before/after:** before - damaged/unharvested stand; after - no stand, no history row, no ledger entry, no marker. The failure leaves no trace.
- **Ledger/NAV effect:** zero cost; NAV of the field is unchanged despite the lost season.
- **Severity:** Medium (it also defeats the SB-H2 marker even if a marker were added).
- **Exact fix:** charge a termination/abandonment cost or write a yield-less history row with an `unharvested_*` marker before clearing the stand.
- **Positive regression:** terminate a mature soybean stand -> history row exists and next planting fitness < 1. **Negative regression:** terminate a failed cover crop -> no soybean penalty.

## SB-M2 - IP premium is not conditioned on realized grade/moisture (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/tools/registry/markets-specialty.ts` :1137-1165 (`gates = specialtyIdentityGates(...)`, `passedSpec`), :1384-1390 (`identityPreservedSettlementCents`); `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` :1194-1270 (paperwork only), `#identityPreservedSettlementCents` :358-375.
- **Caller chain:** specialty sale -> `settledPricing` (grade/moisture-aware) -> `passedSpec` from gates -> premium added to the settled commodity price.
- **Persisted before/after:** a lot stored damp ages to `sample`; its identity record is unchanged; at sale the sample price plus premium is paid while another sample lot without the programme gets only the sample price.
- **Ledger/NAV effect:** premium paid on a degraded lot; NAV overstates the programme lot.
- **Severity:** Medium.
- **Exact fix:** require `effectiveGradeForLot(lot)` in {US No. 1, US No. 2} and moisture <= programme limit for `passedSpec` (or pay the failed-lot price), keeping paperwork gates as an additional condition.
- **Positive regression:** programme lot aged to sample -> no premium, failed-lot discount. **Negative regression:** clean programme lot with all paperwork -> premium paid.

## SB-M3 - Zoned harvest misses soybean calibrated shatter and bee hazard (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/crop-zone-commit.ts` :434-468 (exposure loss handles sunflower/canola only), :575-580 (value factor without `beeHazardYieldFactor`); contrast `src/farmbench/engine/crop-completion-harvest.ts` :588-601 (soybean shatter), :1180-1195 (bee hazard).
- **Caller chain:** `harvest_field` -> zoned path when `field.zones` exists -> `harvestZone` -> zone yield/value factors.
- **Persisted before/after:** a dry soybean zone (moisture below 11%) and a bloom-sprayed zone settle with the generic moisture loss, not the calibrated 0.5 bu/ac/point shatter, and without the 0.88 bee hazard.
- **Ledger/NAV effect:** zoned soybean lot overstated relative to the whole-field path for the same stand.
- **Severity:** Medium.
- **Exact fix:** move the soybean shatter and bee-hazard computation into the shared zone settlement helper (same authority as whole-field), not a second formula.
- **Positive regression:** harvest the same damp/dry soybean stand whole-field vs zoned -> identical shatter factor and bee hazard. **Negative regression:** a clean zone at 13% moisture -> no spurious shatter.

## SB-L1 - Infection pressure does not spread to neighbouring fields (Low)

- **Evidence class:** source-verified (absence of caller).
- **Exact file/symbol:** `src/farmbench/engine/agronomy.ts` :1583-1701 (per-field `infectionPressure` write), `src/farmbench/engine/pests.ts#advancePestPressure` :87-116 (pure per-field accumulator); no adjacency reader found in the engine.
- **Caller chain:** agronomy tick -> stand infection pressure -> this field's harvest/observation only.
- **Persisted before/after:** a heavily infected soybean field leaves neighbours' `infectionPressure` unchanged.
- **Ledger/NAV effect:** neighbour NAV not reduced.
- **Severity:** Low (design limitation; within-field and rotation pressure are real).
- **Exact fix:** in the agronomy tick, seed adjacent fields' pressure from a bounded neighbour term before `advancePestPressure`, or document the non-spread explicitly.
- **Positive regression:** infected field adjacent to a clean one -> clean field pressure rises next tick. **Negative regression:** isolated field -> no change.
