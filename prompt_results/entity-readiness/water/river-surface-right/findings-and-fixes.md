# Findings and fixes — river surface right

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

---

## RS-01 — Surface drought cutoff is not enforced at settlement

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** advertised cut `src/farmbench/catalog/water.ts:76-78` (`cutoff = 0.35 + (1 − reliability)·0.5` = 0.475; availability 0 at/above cutoff); settlement `src/farmbench/engine/water-rights.ts:294` (`availability = 1 − severity·0.25`), used by `checkIrrigationFeasibility` `:746-749` and `applyIrrigateCompletion` `:1671-1679`
- **Why it matters:** For a `river_surface_right` the catalog says availability is `1 − severity/0.475` and **0** once severity ≥ 0.475 (the shipped drought event is severity 1). But `wellCapacityMm` always applies the well's `1 − 0.25·severity`, so an owned surface right still delivers 75% of capacity at severity 1. `selectWaterSource` and `buy_water_right` treat the source as unavailable, while irrigation settlement happily pumps it: an economically exploitable inconsistency (drought-insensitive delivery) that also makes the agent's drought planning wrong.
- **Exact fix:** Make `wellCapacityMm` source-aware: pass the source type (or the `WaterSourceLike`) and use `waterSourceDroughtAvailability` for the cut, keeping the `1,440 × condition` basis. Alternatively stamp the purchased drought-availability basis onto the well/right and read it at settlement.
- **Positive regression:** A surface right irrigated at severity 1 is refused (`WELL_CAPACITY_EXCEEDED` with 0 deliverable mm), matching `get_water_status` availability 0.
- **Negative regression:** A domestic well at severity 1 still delivers 75% capacity, and at severity 0 both sources deliver full reliable capacity.
- **Re-verified:** `src/farmbench/engine/water-rights.ts:283-298`, `:746-749`, `:1671-1679`; `src/farmbench/catalog/water.ts:63-79` (source-verified). Duplicate of WI-01 in `irrigation-window-and-energy`; fix once in `wellCapacityMm`.

---

## RS-02 — Free legacy right and 3,000 LPM well on `irrigation_pivot`/`home_yard` parcels bypasses acquisition

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:195`, `:139`, `:154`; `DEFAULT_WELL_FLOW_LPM` `:82`; parcel features `src/farmbench/catalog/data/parcels.json:45`
- **Why it matters:** On a pivot parcel with no right, `ensureFieldWater` synthesizes a 25 ML / 3,000 LPM right for free, so the agent never needs to buy the 420 LPM surface right (or the well). The acquisition entity is optional exactly where irrigation is possible.
- **Exact fix:** Require a purchased right (return `undefined` → `NO_WATER_RIGHT`), or cap any implied legacy right to the parcel's catalog source and label it legacy.
- **Positive regression:** Pivot field with no purchase → `NO_WATER_RIGHT`; `get_water_status` shows no 3,000 LPM well.
- **Negative regression:** After buying `river_surface_right`, exactly one `WELL-<fieldId>` at 315 LPM exists.
- **Re-verified:** `src/farmbench/engine/water-rights.ts:139-163`, `:195-198`; `src/farmbench/catalog/data/parcels.json:45` (source-verified). Duplicate of WI-02 in `irrigation-window-and-energy`.

---

## RS-03 — Re-buying resets `usedMl` to 0 within the same crop year

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:242`, `:262`; `src/farmbench/tools/registry/water.ts:370`
- **Why it matters:** A second `buy_water_right` in the same year replaces the right with `usedMl: 0`, refreshing the 80 ML allocation for the purchase price (allocation mint).
- **Exact fix:** Treat a re-buy as a renewal: retain `usedMl` within the same `yearIndex` (or reject with `RIGHT_ALREADY_HELD`), only extending expiry.
- **Positive regression:** Use 30 ML, re-buy → remaining stays 50 ML.
- **Negative regression:** Next crop year the annual reset happens once via `normalizeWater`.
- **Re-verified:** `src/farmbench/engine/water-rights.ts:242-250`; `src/farmbench/tools/registry/water.ts:370-378` (source-verified). Duplicate of WI-03 in `irrigation-window-and-energy`.

---

## RS-04 — `get_water_status` advertises catalog cost/ML but settlement divides by 0.65 efficiency

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:169`; `src/farmbench/catalog/water.ts:82`; `src/farmbench/engine/water-rights.ts:785`, `:800`, `:255`
- **Why it matters:** Status shows `round(0.9×11)=10¢/ML`; settlement charges `round(0.9/0.65×11)=15¢/ML` (≈52% higher). The agent's surface-energy budget is systematically understated.
- **Exact fix:** Publish the efficiency-adjusted tariff (or expose `pumpEfficiency`) beside `costCentsPerMl`.
- **Positive regression:** Status `costCentsPerMl` equals settled `irrigationEnergyCostCents / megalitres`.
- **Negative regression:** A pump with efficiency 1 reports and settles 10¢/ML.
- **Re-verified:** `src/farmbench/tools/registry/water.ts:169`; `src/farmbench/catalog/water.ts:82-92`; `src/farmbench/engine/water-rights.ts:785-797`, `:800-816`, `:1779-1791` (source-verified). Duplicate of WI-04 in `irrigation-window-and-energy`.

---

## RS-05 — `selectWaterSource` ignores drought-deliverable volume (only `availability > 0`)

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/catalog/water.ts:137-151`
- **Why it matters:** The filter requires only `annual_limit_ml ≥ requiredMl` and availability > 0, then sorts by cost per ML. With severity 0.4 the surface availability is ~0.16 but it is still chosen over the well purely because 9.9 < 21.6 ¢/ML, even though it cannot deliver the required volume. The recommendation can therefore be un-pumpable under drought.
- **Exact fix:** Compare `annual_limit_ml × waterSourceDroughtAvailability` against `requiredMl` (and capacity against `requiredDailyLpm`), or sort by cost per *delivered* ML.
- **Positive regression:** At severity 0.4 with requiredMl 60, the surface source (80×0.16 ≈ 13 ML available) is not recommended; the well (25 ML) is only recommended if it meets the volume.
- **Negative regression:** At severity 0 both sources remain candidates and cost ordering is unchanged.
- **Re-verified:** `src/farmbench/catalog/water.ts:118-152`, filter at `:137-144`, sort at `:145-151` (source-verified). Refinement: when `requiredDailyLpm` is supplied the daily-capacity filter (`:141-143`) does apply drought availability, so the gap is specifically the annual-volume term (`annual_limit_ml >= requiredMl` without `× availability`).

---

## RS-06 — Irrigation feasibility rejections omit an enabling tool

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work-irrigation-gates.ts:82-84`; data `src/farmbench/engine/water-rights.ts:678-761`
- **Why it matters:** `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` are specific and non-destructive but do not name the next tool.
- **Exact fix:** Attach `enablingTool` per code (as the burst gate already does at `:1104`).
- **Positive regression:** Each rejection contains a registered `enablingTool`.
- **Negative regression:** A successful order is unchanged.
- **Re-verified:** `src/farmbench/tools/registry/field-work-irrigation-gates.ts:82-84`; `src/farmbench/engine/water-rights.ts:678-761`, burst `enablingTool` at `:1093-1106` (source-verified). Duplicate of WI-05 in `irrigation-window-and-energy`; this report already has the full code list.

---

## RS-07 — Setback gate is opt-in at opening and caller-selectable afterwards

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scenario.ts:694`; `src/farmbench/tools/registry/water.ts:521`; consumed `src/farmbench/engine/water-rights.ts:1735`
- **Why it matters:** Distances exist only if the opening passes them; the agent can then raise them itself. For a surface right the stream setback (<10 m & >20 mm) is the relevant gate and can be silently absent.
- **Exact fix:** Seed from `parcelSetbackDistances` unconditionally and constrain caller writes to the parcel catalog (or use the tighter value).
- **Positive regression:** Opening stamps distances; a 25 mm pass at 8 m from water yields a breach and 0.7 efficacy.
- **Negative regression:** A field 60 m from water delivers at efficacy 1 with no warning.
- **Re-verified:** `src/farmbench/engine/scenario.ts:464-482`, `:694-702`; `src/farmbench/tools/registry/water.ts:521-626`; `src/farmbench/engine/water-rights.ts:1735-1748` (source-verified). Duplicate of WI-06 in `irrigation-window-and-energy`.

---

## RS-08 — Right expiry is off by one crop year

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:199-204`, `:249`
- **Why it matters:** A 1-year right remains valid through the following year (`<` instead of `<=`).
- **Exact fix:** Compare `expiresYearIndex <= yearIndex` and mirror in the expired notice path `:1643`.
- **Positive regression:** A 1-year right is expired on day 1 of the next year.
- **Negative regression:** A 2-year right stays valid through year 1.
- **Re-verified:** `src/farmbench/engine/water-rights.ts:199-204`, `:249`, `:1643-1646` (source-verified). Duplicate of WI-08 in `irrigation-window-and-energy`.

---

## RS-09 — NAV water-right capital is flat per acre, ignoring source, limit and expiry

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scoring.ts:243`, `:218`
- **Why it matters:** An 80 ML surface right and a 25 ML well right on the same acres score identically; expired rights keep full residual.
- **Exact fix:** Value from `annualLimitMl`, `capacityLpm` and remaining term; drop expired rights.
- **Positive regression:** 80 ML right with 3 years left > 25 ML right with 1 year left; expired right = 0.
- **Negative regression:** A fresh right still adds a bounded positive residual.
- **Re-verified:** `src/farmbench/engine/scoring.ts:218`, `:241-247` (source-verified). Duplicate of WI-09 in `irrigation-window-and-energy`.

---

## RS-10 — Stale prompt premise: `fieldWaterBudgetView` and `frostGuardActiveOn` have production callers

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observability.ts:597`; `src/farmbench/engine/water-operations.ts:434`; `src/farmbench/tools/registry/water-operations.ts:321`
- **Why it matters:** The guardrail text calling them callerless is no longer true and would misclassify live code as advisory.
- **Exact fix:** Update the prompt/doc to cite these callers.
- **Positive regression:** `grep fieldWaterBudgetView src/farmbench` finds the observability caller.
- **Negative regression:** Removing the caller makes the grep empty again.
- **Re-verified:** `src/farmbench/tools/registry/observability.ts:597`; `src/farmbench/engine/water-operations.ts:434`; `src/farmbench/tools/registry/water-operations.ts:321` (source-verified). Duplicate of WI-10 in `irrigation-window-and-energy`.

---

## RS-11 — `get_water_status` does not expose the full stage-weight table

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:219`; `src/farmbench/engine/water-rights.ts:819`
- **Why it matters:** The agent can see only the current stand's weight, not the numeric weights it could aim for.
- **Exact fix:** Include the crop-filtered `IRRIGATION_STAGE_WEIGHTS` subset in the status payload.
- **Positive regression:** Status returns the numeric weights for the field's crop.
- **Negative regression:** The current-stage advice weight still matches the table.

---

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| RS-01 | Confirmed (High) - `water-rights.ts:283-298`, `:746-749`, `:1671-1679` |
| RS-02 | Confirmed (High) - `water-rights.ts:139-163`, `:195-198`; `parcels.json:45` |
| RS-03 | Confirmed (High) - `water-rights.ts:242-250`; `registry/water.ts:370-378` |
| RS-04 | Confirmed (Medium) - `registry/water.ts:169`; `water-rights.ts:785-797` |
| RS-05 | Confirmed (Medium) - `catalog/water.ts:137-144`; daily filter at `:141-143` is drought-aware |
| RS-06 | Confirmed (Medium) - `field-work-irrigation-gates.ts:82-84`; `water-rights.ts:678-761` |
| RS-07 | Confirmed (Medium) - `scenario.ts:464-482`, `:694-702`; `registry/water.ts:521-626` |
| RS-08 | Confirmed (Low) - `water-rights.ts:199-204`, `:249`, `:1643-1646` |
| RS-09 | Confirmed (Low) - `scoring.ts:218`, `:241-247` |
| RS-10 | Confirmed (Low) - `observability.ts:597`; `water-operations.ts:434`; `registry/water-operations.ts:321` |
| RS-11 | Confirmed (Low) - `registry/water.ts:219-223`; `water-rights.ts:819-832` |

Totals: confirmed 11 · corrected 0 · invalidated 0 · superseded 0 · needs-runtime 0 · new 0.
Runtime not re-probed.
