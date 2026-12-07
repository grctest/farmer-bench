# Findings and fixes — irrigation window, stage weights and energy

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

---

## WI-01 — Surface drought cutoff is not enforced at settlement

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** advertised `src/farmbench/catalog/water.ts:76-78`; settlement `src/farmbench/engine/water-rights.ts:294`; used `:746`, `:1671`
- **Why it matters:** `wellCapacityMm` applies the well's `1 − 0.25·severity` to every source. A surface right whose availability is 0 at severity 1 still delivers 75% capacity, so the scheduling decision the agent sees (availability, recommendation) is not the water it actually gets. It also means a "drought-limited" source is not actually limited.
- **Exact fix:** Make `wellCapacityMm` take the source type (or `WaterSourceLike`) and use `waterSourceDroughtAvailability`; keep `1,440 × condition` and acres as-is.
- **Positive regression:** At severity 1 a surface right is refused with 0 deliverable mm, matching `get_water_status` availability 0.
- **Negative regression:** A domestic well at severity 1 still delivers 75%; both sources deliver full at severity 0.

---

## WI-02 — Free legacy right and 3,000 LPM well on `irrigation_pivot`/`home_yard` parcels bypasses acquisition

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:195`, `:139`, `:154`, `:82`; `src/farmbench/catalog/data/parcels.json:12`, `:45`
- **Why it matters:** On supported parcels with no right, a free 25 ML / 3,000 LPM well is synthesized. Scheduling then uses a source far larger than either catalog source without the agent buying one, so the stage-weighted economics are not the catalog economics.
- **Exact fix:** Return `undefined` (→ `NO_WATER_RIGHT`) unless a purchased right exists, or cap any implied legacy right to the parcel's catalog source and disclose it.
- **Positive regression:** Pivot field with no purchase is refused; no 3,000 LPM well in status.
- **Negative regression:** A purchased right yields exactly one well at the purchased capacity.

---

## WI-03 — Re-buying a right resets `usedMl` to 0 within the same crop year

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:242`, `:262`; `src/farmbench/tools/registry/water.ts:370`
- **Why it matters:** Re-purchase refreshes the annual allocation, so a scheduling season can draw more than the permitted ML for the purchase price.
- **Exact fix:** Treat a re-buy as a renewal: keep `usedMl` within the same `yearIndex` (or reject `RIGHT_ALREADY_HELD`) and only extend expiry.
- **Positive regression:** Use 10 ML, re-buy → remaining unchanged.
- **Negative regression:** The next crop year resets once via `normalizeWater`.

---

## WI-04 — `get_water_status` advertises catalog cost/ML but settlement divides by 0.65 pump efficiency

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:169`; `src/farmbench/catalog/water.ts:82`; `src/farmbench/engine/water-rights.ts:785`, `:800`, `:255`
- **Why it matters:** The scheduling agent budgets from 22¢/ML (well) or 10¢/ML (surface) but is billed 33¢/ML or 15¢/ML. The per-mm cost the agent computes is ~35% low.
- **Exact fix:** Publish `energy_kwh_per_ml / pumpEfficiency × ¢/kWh` (or expose `pumpEfficiency`) beside `costCentsPerMl`.
- **Positive regression:** Status cost per ML equals settled cost per ML for the same volume.
- **Negative regression:** Efficiency 1 leaves the catalog figure unchanged.

---

## WI-05 — Feasibility rejections omit an enabling tool

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work-irrigation-gates.ts:82-84`; codes `src/farmbench/engine/water-rights.ts:678-761`
- **Why it matters:** `WATER_RIGHT_EXCEEDED` and `WELL_CAPACITY_EXCEEDED` are exactly the scheduling guard paths, yet they do not tell the agent to wait, buy a right, or test the well.
- **Exact fix:** Add `enablingTool` per code (as burst already does at `:1104`).
- **Positive regression:** Each rejection carries a registered enabling tool.
- **Negative regression:** Successful scheduling is unchanged.

---

## WI-06 — Setback gate is opt-in at opening and caller-selectable afterwards

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scenario.ts:694`; `src/farmbench/tools/registry/water.ts:521`; consumed `src/farmbench/engine/water-rights.ts:1735`
- **Why it matters:** Without opening distances, a pass delivers at efficacy 1; the agent can also set the distances itself. The 0.7 efficacy that the settlement claims to apply is therefore not reliably applied.
- **Exact fix:** Always seed from `parcelSetbackDistances`; constrain caller writes to the parcel catalog or take the tighter value.
- **Positive regression:** Default opening stamps distances; a 20 mm pass 10 m from the well delivers at 0.7.
- **Negative regression:** A far field delivers at efficacy 1.

---

## WI-07 — Full `IRRIGATION_STAGE_WEIGHTS` table is not exposed

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:219`; `src/farmbench/engine/water-rights.ts:819`
- **Why it matters:** This entity is about scheduling by stage, but the agent only sees the current stand's weight and peak stage names, not the numeric weights of alternative stages, so it cannot trade "water now (0.7) vs wait for flowering (1.5)".
- **Exact fix:** Include the crop-filtered `IRRIGATION_STAGE_WEIGHTS` subset in `get_water_status` and in the advice payload.
- **Positive regression:** Status returns the numeric weights for the crop.
- **Negative regression:** The current-stage weight still matches the table.

---

## WI-08 — Right expiry is off by one crop year

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:199-204`, `:249`
- **Why it matters:** `<` instead of `<=` makes a 1-year right valid for two crop years.
- **Exact fix:** Use `expiresYearIndex <= yearIndex`, mirrored at `:1643`.
- **Positive regression:** 1-year right expires on day 1 of the next year.
- **Negative regression:** 2-year right remains valid through year 1.

---

## WI-09 — NAV water-right capital is flat per acre, ignoring source, limit and expiry

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scoring.ts:243`, `:218`
- **Why it matters:** Different sources/limits score identically and expired rights keep residual.
- **Exact fix:** Value from limit, capacity and remaining term; exclude expired rights.
- **Positive regression:** Higher-limit, longer-term right scores higher; expired = 0.
- **Negative regression:** Fresh right adds a bounded positive residual.

---

## WI-10 — Stale prompt premise: `fieldWaterBudgetView` and `frostGuardActiveOn` have production callers

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observability.ts:597`; `src/farmbench/engine/water-operations.ts:434`; `src/farmbench/tools/registry/water-operations.ts:321`
- **Why it matters:** The guardrail calling them callerless would misclassify live code as advisory.
- **Exact fix:** Update the prompt/doc.
- **Positive regression:** Grep finds the callers.
- **Negative regression:** Removing them makes the grep empty.

---

## WI-11 — Caller-supplied `growthStage` overrides the persisted stand stage for stage weighting

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry-work-orders.ts:2242-2265` (accepts a caller `growthStage` string into `effectData.growthStage`); `src/farmbench/engine/water-rights.ts:1724-1726` (`irrigationStageWeight(field.cropStand?.cropId, effectData.growthStage ?? field.cropStand?.stage)`)
- **Why it matters:** The stage weight is a multiplier on effective soil water (1.5× at flowering vs 0.7× at emergence). Because the caller can name any stage, an agent can claim flowering weight at emergence, receiving up to ~2× more soil water per pumped mm and per cent of energy. It is bounded by field capacity but is a free, unverified economic advantage and contradicts the "persisted truth, not caller labels" gate.
- **Exact fix:** Ignore `effectData.growthStage` for settlement and always read `field.cropStand?.stage` (echo the caller value in `ignoredArgs`); or validate it against the persisted stage and refuse a mismatch.
- **Positive regression:** Passing `growthStage: 'flowering'` at emergence settles at 0.7 and echoes the ignored key in a `WATER_CALLER_INPUT_IGNORED` notice.
- **Negative regression:** At a genuine flowering stand, the 1.5 weight still applies without any caller argument.
