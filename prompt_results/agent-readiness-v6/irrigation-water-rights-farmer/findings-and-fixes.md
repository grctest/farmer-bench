# Findings and fixes — irrigation and water-rights farmer

Ranked Critical/High/Medium/Low. Source-verified unless labelled. Runtime not re-probed.

## F27-01 (High, confirmed) — permit usage and pumping energy charge the full applied mm while soil receives VRI-weighted mm

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (lines 1749-1791); `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` (lines 100-124).
- **Re-verified:** `settleVariableIrrigation` still returns `effectiveMm = appliedMm × factor` per zone (`variable-irrigation.ts:113-122`); the completion still acreage-weights those values for soil water (`water-rights.ts:1751-1760`), while `volumeMl` (`:1770-1771`), `energyKwh` (`:1772-1776`) and `costCents` (`:1786-1791`) use `appliedMm`. The split is documented as intentional at `:1721-1723`, but the VRI semantics ("a zone's factor changes only the effective mm that reaches the root zone", `variable-irrigation.ts:94-99`) still mean the paid depth and the credited depth differ. (source-verified)
- **Why:** `settleVariableIrrigation` gives each zone `effectiveMm = appliedMm × factor`. The completion then acreage-weights those effective values into `effectiveMm` for soil water (lines 1753-1760), but `volumeMl = irrigationVolumeLitres(appliedMm, order.acres)` (line 1771), `energyKwh` (line 1772-1776) and `costCents` (line 1786-1791) all use the **full appliedMm**. With two equal zones at factor 0.5 the field receives about half the soil water but the right is debited and energy charged for the full depth. A VRI prescription therefore pays for water the crop never gets.
- **Exact fix:** choose one physical basis. Either meter the actually pumped depth (use the acre-weighted effective mm for `volumeMl`, `energyKwh` and `costCents`), or keep the full-depth charge and credit every zone the full depth (remove the acreage weighting). The former matches the VRI semantics (factor changes what reaches the root zone); the latter matches "the pass applies full depth to every zone".
- **Positive regression:** two equal zones at factors 0.5 and 1.0 charge permit/energy for the mean delivered depth (0.75×) and the soil increases by the same acre-weighted depth; no water is paid for but undelivered.
- **Negative regression:** a neutral field (both factors 1) still charges exactly `appliedMm` and adds exactly `appliedMm × deliveryFactor` to soil; the annual limit is still enforced and a retry of the same order id does not double-debit.

## F27-02 (Medium, confirmed) — stage and uniformity multipliers can credit more soil water than was pumped

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (lines 1724-1760); `src/farmbench/engine/water-rights.ts#IRRIGATION_STAGE_WEIGHTS` (lines 819-832), `#irrigationStageWeight` (839-849).
- **Re-verified:** `deliveryFactor = stageWeight × uniformityFactor × setback` (`water-rights.ts:1747-1748`) is still multiplied into the soil-water credit (`:1760`, `:1762`) while the charge stays on `appliedMm`. Peak weights are still 1.5 (corn flowering), 1.4 (soybean/potato grain fill, canola flowering), 1.3 (sugar beet vegetative) (`:819-832`). (source-verified)
- **Why:** `effectiveMm = weightedMm × stageWeight × uniformityFactor × setback`. Peak stage weights reach 1.5 (corn flowering, potato grain fill 1.4, sugar beet vegetative 1.3). At 10 mm applied and stage weight 1.5, the soil gains 15 mm while only 10 mm is pumped and charged. The multiplier is meant to represent *value* of water, but it is applied to the *physical* soil-water pool, so a field can be brought to field capacity with less permit usage and pumping cost. This is the mirror image of F27-01.
- **Exact fix:** apply stage value to yield/quality response, not to the soil-water volume. Keep `effectiveMm` as the physical delivered depth (VRI × uniformity × setback) and carry `stageWeight` into the crop stress/yield computation instead.
- **Positive regression:** at peak stage, 10 mm pumped adds at most 10 mm (minus setback/uniformity) to soil, while yield benefit is higher than off-peak.
- **Negative regression:** a mature field (weight 0.5) does not double-count water either; soil increase never exceeds pumped depth; field capacity still caps retention.

## F27-03 (Low, confirmed) — documented implementation-map files are missing

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Re-verified:** a glob of `lat.md/*.md` returns none of these four files in the current tree. (source-verified)
- **Why:** named by the brief but absent from `lat.md/`.
- **Exact fix:** restore them or update the brief/AGENTS contract.
- **Positive regression:** every referenced map file resolves. **Negative regression:** a broken wiki target is reported by `lat check`.

## Notes on prior findings

- Prior **F27-01** (VRI acreage-weights depth but charges full ordered mm) reproduces as F27-01 above.
- No Critical defect (state corruption / harness crash) was established in this source pass.

## Enhancement pass summary

| Finding | Disposition | Basis |
| --- | --- | --- |
| F27-01 | Confirmed (High) | `water-rights.ts:1749-1791`; `variable-irrigation.ts:100-124` |
| F27-02 | Confirmed (Medium) | `water-rights.ts:819-849,1724-1762` |
| F27-03 | Confirmed (Low) | `lat.md/*.md` glob: four named files absent |

Counts: 3 confirmed, 0 corrected, 0 invalidated, 0 new. Runtime not re-probed.
