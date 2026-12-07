# Findings and fixes — water-right acquisition and feasibility

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

---

## WA-01 — Free legacy right and 3,000 LPM well on `irrigation_pivot`/`home_yard` parcels bypasses acquisition

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:195` (`ensureFieldWater`), `:139` (`defaultRight`), `:154` (`defaultWell`), `:82` (`DEFAULT_WELL_FLOW_LPM`); features `src/farmbench/catalog/data/parcels.json:12`, `:45`
- **Why it matters:** On a pivot/home_yard parcel with no right, a free 25 ML / 3,000 LPM right+well is synthesized, so the agent can irrigate without ever calling `buy_water_right`. The whole acquisition entity is optional exactly where irrigation is possible, and the default well is 20× the domestic well.
- **Exact fix:** In `ensureFieldWater`, return `undefined` (→ `NO_WATER_RIGHT`) when no purchased right exists; or, if a legacy implied right must remain, cap it to the parcel's catalog source and label it legacy on a notice.
- **Positive regression:** Pivot field, no purchase → `irrigate_field` returns `NO_WATER_RIGHT`; `get_water_status` shows no 3,000 LPM well.
- **Negative regression:** After `buy_water_right`, exactly one `WELL-<fieldId>` exists with the purchased capacity.

---

## WA-02 — Re-buying a right resets `usedMl` to 0 within the same crop year

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:242`, `:262`; `src/farmbench/tools/registry/water.ts:370`
- **Why it matters:** Re-purchase replaces the right with `usedMl: 0`, refreshing the annual allocation for the purchase price (allocation mint) and extending expiry.
- **Exact fix:** Treat a second purchase as a renewal: keep `usedMl` within the same `yearIndex` (or reject `RIGHT_ALREADY_HELD` with an `enablingTool`) and only extend `expiresYearIndex`.
- **Positive regression:** Use 10 ML, re-buy → remaining unchanged.
- **Negative regression:** New crop year resets once via `normalizeWater`.

---

## WA-03 — `get_water_status` advertises catalog cost/ML but settlement divides by 0.65 pump efficiency

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:169`; `src/farmbench/catalog/water.ts:82`; `src/farmbench/engine/water-rights.ts:785`, `:800`, `:255`
- **Why it matters:** Status shows 22¢/ML (well) or 10¢/ML (surface) while settlement charges 33¢/ML or 15¢/ML. The agent's energy budget is understated by ~1/0.65.
- **Exact fix:** Publish `energy_kwh_per_ml / pumpEfficiency × ¢/kWh` (or expose `pumpEfficiency`) beside `costCentsPerMl`.
- **Positive regression:** Status cost equals settled cost per ML.
- **Negative regression:** Efficiency 1 keeps 22¢/ML.

---

## WA-04 — Feasibility rejections omit an enabling tool

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work-irrigation-gates.ts:82-84`; codes `src/farmbench/engine/water-rights.ts:678-761`
- **Why it matters:** Codes are specific and non-destructive, but `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` do not name the next tool (only burst does, `:1104`).
- **Exact fix:** Add `enablingTool` per code in `checkIrrigationFeasibility` data.
- **Positive regression:** Every rejection carries a registered enabling tool.
- **Negative regression:** A successful order is unchanged.

---

## WA-05 — Setback gate is opt-in at opening and caller-selectable afterwards

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scenario.ts:694`; `src/farmbench/tools/registry/water.ts:521`; consumed `src/farmbench/engine/water-rights.ts:1735`
- **Why it matters:** Opening stamps no distances unless `setbackDistances` is passed; the agent can then set them itself via `set_field_setbacks`, so the setback gate can be absent or evaded.
- **Exact fix:** Always seed from `parcelSetbackDistances`; constrain `set_field_setbacks` to the parcel catalog (or take the tighter value at settlement).
- **Positive regression:** Default opening stamps distances; a breach yields 0.7 efficacy.
- **Negative regression:** A far field delivers at efficacy 1.

---

## WA-06 — Right expiry is off by one crop year

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:199-204`, `:249`
- **Why it matters:** `<` instead of `<=` makes a 1-year right valid for two crop years.
- **Exact fix:** Use `expiresYearIndex <= yearIndex` and mirror at `:1643`.
- **Positive regression:** 1-year right expires on day 1 of the next year.
- **Negative regression:** 2-year right valid through year 1.

---

## WA-07 — NAV water-right capital is flat per acre, ignoring source, limit and expiry

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scoring.ts:243`, `:218`
- **Why it matters:** Rights of different value score identically and expired rights keep residual.
- **Exact fix:** Value from limit, capacity and remaining term; exclude expired rights.
- **Positive regression:** Higher-limit, longer-term right scores higher; expired = 0.
- **Negative regression:** Fresh right adds a bounded positive residual.

---

## WA-08 — Stale prompt premise: `fieldWaterBudgetView` and `frostGuardActiveOn` have production callers

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observability.ts:597`; `src/farmbench/engine/water-operations.ts:434`; `src/farmbench/tools/registry/water-operations.ts:321`
- **Why it matters:** Calling them callerless would misclassify live code as advisory.
- **Exact fix:** Update the prompt/doc guardrail.
- **Positive regression:** Grep finds the callers.
- **Negative regression:** Removing them makes the grep empty.

---

## WA-09 — `buy_water_right` accepts and validates `acres` but then ignores it

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:267-295` (`ignoredArgs` includes `acres`), `:299` (price uses `field.acres`)
- **Why it matters:** The schema invites an `acres` argument that has no effect (beyond rejecting values above the field size). It is safe (prevents WF-01) but surprising; an agent trying to buy a partial-field right silently gets a full-field right at full price.
- **Exact fix:** Either document `acres` as unsupported in the tool description/schema, or honour it by sizing `right.acres`/price to the requested acres (which would reopen WF-01 and require a matching feasibility check).
- **Positive regression:** Passing `acres: 20` returns an explicit note that the right covers the whole field, or a 20-acre right consistent with the price.
- **Negative regression:** Passing `acres > field.acres` still returns `VALIDATION_ERROR`.

---

## WA-10 — `get_water_status` does not expose the full stage-weight table

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:219`; `src/farmbench/engine/water-rights.ts:819`
- **Why it matters:** Only the current stand's weight is visible, not the numeric weights for planning.
- **Exact fix:** Include the crop-filtered `IRRIGATION_STAGE_WEIGHTS` subset in the payload.
- **Positive regression:** Status returns numeric weights for the crop.
- **Negative regression:** The current-stage advice weight still matches the table.
