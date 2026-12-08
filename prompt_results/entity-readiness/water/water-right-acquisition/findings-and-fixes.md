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
- **Re-verified:** `engine/water-rights.ts:195-198` still synthesizes `defaultRight` (25 ML) and `defaultWell` (3,000 LPM, 0.65 efficiency) when `parcelSupportsIrrigation` is true and no right exists; `:108-116` gates only `irrigation_pivot`/`home_yard` (source-verified).

---

## WA-02 — Re-buying a right resets `usedMl` to 0 within the same crop year

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:242`, `:262`; `src/farmbench/tools/registry/water.ts:370`
- **Why it matters:** Re-purchase replaces the right with `usedMl: 0`, refreshing the annual allocation for the purchase price (allocation mint) and extending expiry.
- **Exact fix:** Treat a second purchase as a renewal: keep `usedMl` within the same `yearIndex` (or reject `RIGHT_ALREADY_HELD` with an `enablingTool`) and only extend `expiresYearIndex`.
- **Positive regression:** Use 10 ML, re-buy → remaining unchanged.
- **Negative regression:** New crop year resets once via `normalizeWater`.
- **Re-verified:** `engine/water-rights.ts:242-250` builds the replacement right with `usedMl: 0` and a fresh expiry; `:262-269` filters out the old right and well by id, so both are replaced (source-verified).
- **Improved fix:** the same replacement also discards the existing `WellCapacityState` (`condition`, `lastTestYearIndex`, `lastTestDay`) because `:266-269` filters the well out and `:251-258` writes a new one with `condition: 100`. A renewal should preserve the well record (and its tariff/test history) and update only `capacityLpm`/`energyKwhPerMl`, otherwise a re-purchase is an implicit well rebuild. Regression: test the well on day 10, re-buy the same source, `lastTestDay` must remain 10 (today it is dropped) and a catalog tariff change must not silently reset condition.

---

## WA-03 — `get_water_status` advertises catalog cost/ML but settlement divides by 0.65 pump efficiency

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:169`; `src/farmbench/catalog/water.ts:82`; `src/farmbench/engine/water-rights.ts:785`, `:800`, `:255`
- **Why it matters:** Status shows 22¢/ML (well) or 10¢/ML (surface) while settlement charges 33¢/ML or 15¢/ML. The agent's energy budget is understated by ~1/0.65.
- **Exact fix:** Publish `energy_kwh_per_ml / pumpEfficiency × ¢/kWh` (or expose `pumpEfficiency`) beside `costCentsPerMl`.
- **Positive regression:** Status cost equals settled cost per ML.
- **Negative regression:** Efficiency 1 keeps 22¢/ML.
- **Re-verified:** `catalog/water.ts:82-92` still omits efficiency; `engine/water-rights.ts:785-797` divides by `pumpEfficiency`, and `engine/water-rights.ts:159`/`:255` stamp 0.65 on every default/purchased well. Arithmetic: well `1.8 kWh/ML × 12¢ = 22¢/ML` advertised vs `1.8 ÷ 0.65 × 12 = 33¢/ML` settled; surface `0.9 × 11 = 10¢/ML` vs `0.9 ÷ 0.65 × 11 = 15¢/ML` (source-verified).

---

## WA-04 — Feasibility rejections omit an enabling tool

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work-irrigation-gates.ts:82-84`; codes `src/farmbench/engine/water-rights.ts:678-761`
- **Why it matters:** Codes are specific and non-destructive, but `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` do not name the next tool (only burst does, `:1104`).
- **Exact fix:** Add `enablingTool` per code in `checkIrrigationFeasibility` data.
- **Positive regression:** Every rejection carries a registered enabling tool.
- **Negative regression:** A successful order is unchanged.
- **Re-verified:** `engine/water-rights.ts:640-771` returns bare `data` for `NO_WATER_RIGHT`/`WATER_RIGHT_ACREAGE_EXCEEDED`/`WATER_RIGHT_EXCEEDED`/`WELL_CAPACITY_EXCEEDED`/`SOIL_SATURATED`/`BELOW_WILTING_POINT`; only the burst gate carries `enablingTool: 'repair_burst_pipe'` (`:1101-1105`), and `tools/registry/field-work-irrigation-gates.ts:82-84` forwards the code/data unchanged (source-verified). `IRRIGATION_ASSET_FAILED` at `:56-65` is the other code that names a tool.

---

## WA-05 — Setback gate is opt-in at opening and caller-selectable afterwards

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scenario.ts:694`; `src/farmbench/tools/registry/water.ts:521`; consumed `src/farmbench/engine/water-rights.ts:1735`
- **Why it matters:** Opening stamps no distances unless `setbackDistances` is passed; the agent can then set them itself via `set_field_setbacks`, so the setback gate can be absent or evaded.
- **Exact fix:** Always seed from `parcelSetbackDistances`; constrain `set_field_setbacks` to the parcel catalog (or take the tighter value at settlement).
- **Positive regression:** Default opening stamps distances; a breach yields 0.7 efficacy.
- **Negative regression:** A far field delivers at efficacy 1.
- **Re-verified:** `engine/scenario.ts:694-701` stamps `parcelSetbackDistances` only when `options.setbackDistances` is supplied (no standard opening does); `tools/registry/water.ts:527-635` accepts any caller distance and only bounds it to 0..1,000 m via `withFieldSetbacks`/`boundedFieldSetback` (`engine/water-rights.ts:1401-1439`); settlement reads the field values at `engine/water-rights.ts:1735-1748` (source-verified).

---

## WA-06 (Low -> Medium) — Right expiry is off by one crop year

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:199-204`, `:249`
- **Why it matters:** `<` instead of `<=` makes a 1-year right valid for two crop years.
- **Exact fix:** Use `expiresYearIndex <= yearIndex` and mirror at `:1643`.
- **Positive regression:** 1-year right expires on day 1 of the next year.
- **Negative regression:** 2-year right valid through year 1.
- **Re-verified:** `:249` writes `expiresYearIndex = yearIndex + max(1, years)`; `:199-204` refuses only when `expiresYearIndex < yearIndex`, so a years=1 right bought in year 0 (expiry 1) stays valid in years 0 and 1, and `normalizeWater` (`:119-136`) grants it a fresh annual allocation in the second year (source-verified). Regraded Low -> Medium: it is not merely cosmetic drift - it doubles the allocation delivered per purchase price. The completion-path mirror at `:1643-1645` makes the same `<` comparison, so expiry is consistent but consistently late.

---

## WA-07 — NAV water-right capital is flat per acre, ignoring source, limit and expiry

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scoring.ts:243`, `:218`
- **Why it matters:** Rights of different value score identically and expired rights keep residual.
- **Exact fix:** Value from limit, capacity and remaining term; exclude expired rights.
- **Positive regression:** Higher-limit, longer-term right scores higher; expired = 0.
- **Negative regression:** Fresh right adds a bounded positive residual.
- **Re-verified:** `engine/scoring.ts:243-249` still values every right at `acres × WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE` (1,000¢, `:218`); `annualLimitMl`, `sourceType` and `expiresYearIndex` are never read (source-verified).

---

## WA-08 — Stale prompt premise: `fieldWaterBudgetView` and `frostGuardActiveOn` have production callers

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observability.ts:597`; `src/farmbench/engine/water-operations.ts:434`; `src/farmbench/tools/registry/water-operations.ts:321`
- **Why it matters:** Calling them callerless would misclassify live code as advisory.
- **Exact fix:** Update the prompt/doc guardrail.
- **Positive regression:** Grep finds the callers.
- **Negative regression:** Removing them makes the grep empty.
- **Re-verified:** `fieldWaterBudgetView` is called by the `get_field_status` handler at `tools/registry/observability.ts:597` (import `:155`); `frostGuardActiveOn` is called at `engine/water-operations.ts:434` and `tools/registry/water-operations.ts:321` (source-verified). Both are production callers, so the original prompt guardrail is stale.

---

## WA-09 — `buy_water_right` accepts and validates `acres` but then ignores it

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:267-295` (`ignoredArgs` includes `acres`), `:299` (price uses `field.acres`)
- **Why it matters:** The schema invites an `acres` argument that has no effect (beyond rejecting values above the field size). It is safe (prevents WF-01) but surprising; an agent trying to buy a partial-field right silently gets a full-field right at full price.
- **Exact fix:** Either document `acres` as unsupported in the tool description/schema, or honour it by sizing `right.acres`/price to the requested acres (which would reopen WF-01 and require a matching feasibility check).
- **Positive regression:** Passing `acres: 20` returns an explicit note that the right covers the whole field, or a 20-acre right consistent with the price.
- **Negative regression:** Passing `acres > field.acres` still returns `VALIDATION_ERROR`.
- **Re-verified:** `tools/registry/water.ts:267-274` validates `acres` against the field, `:289-295` lists it in `ignoredArgs`, and `:296-300` prices from `field.acres`; `engine/water-rights.ts:242-250` writes `acres: field.acres` (source-verified).

---

## WA-10 — `get_water_status` does not expose the full stage-weight table

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:219`; `src/farmbench/engine/water-rights.ts:819`
- **Why it matters:** Only the current stand's weight is visible, not the numeric weights for planning.
- **Exact fix:** Include the crop-filtered `IRRIGATION_STAGE_WEIGHTS` subset in the payload.
- **Positive regression:** Status returns numeric weights for the crop.
- **Negative regression:** The current-stage advice weight still matches the table.
- **Re-verified:** `tools/registry/water.ts:214-223` returns only `windowAdvice` (`weight`, `inPeakWindow`, `peakStages`) per field; `IRRIGATION_STAGE_WEIGHTS` (`engine/water-rights.ts:819-832`) is not included as numbers (source-verified).

---

## New findings (enhancement pass)

## NEW-01 (Medium) — A purchased water right bypasses the parcel irrigation-capability gate

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/water.ts:252-274` (`buy_water_right` checks only that the field and source exist); `src/farmbench/engine/water-rights.ts:194-198` (an existing right short-circuits `parcelSupportsIrrigation`); `:108-116` (capability = `irrigation_pivot` or `home_yard`).
- **Why it matters:** `parcelSupportsIrrigation` is only consulted when the field has no right. Buying a right on any parcel - including one with no pivot or home-yard well - persists a right and well, after which `checkIrrigationFeasibility` and `applyIrrigateCompletion` (`:1632-1638`, parcel features not even passed) accept irrigation on that parcel. The physical capability gate is therefore opt-in for anyone who pays for a right, which is the opposite of its stated purpose. `ensureFieldWater` even documents "A purchased right survives without parcel features", so this is deliberate for right survival but leaks into irrigation permission.
- **Exact fix:** In `buy_water_right`, refuse with `VALIDATION_ERROR` (`rejectionCode: 'PARCEL_NOT_IRRIGABLE'`, `enablingTool: 'lease_parcel'`) when the parcel lacks `irrigation_pivot`/`home_yard`; and in `checkIrrigationFeasibility`/`applyIrrigateCompletion` pass the parcel features and reject irrigation (not right ownership) when unsupported - keeping an existing right readable/refundable rather than deleting it.
- **Positive regression:** Buying on a dryland parcel is refused (or succeeds but `irrigate_field` returns `NO_WATER_RIGHT`/`PARCEL_NOT_IRRIGABLE`); a pivot/home_yard parcel is unchanged.
- **Negative regression:** An already-purchased right on a now-unsupported parcel is not destroyed and still appears in `get_water_status`; a supported parcel irrigates exactly as before.

---

## Enhancement pass summary

Re-verified against current `src/farmbench` (no runtime probe; setup seed 42, current ruleset, "standard diversified farm", 365 days would apply but was not run).

| Finding | Disposition | Note |
|---|---|---|
| WA-01 | Confirmed | free legacy right/well still synthesized for pivot/home_yard (`water-rights.ts:195-198`) |
| WA-02 | Confirmed | re-purchase still zeroes `usedMl`; fix improved to preserve the well record |
| WA-03 | Confirmed | 22 vs 33¢/ML (well), 10 vs 15¢/ML (surface) |
| WA-04 | Confirmed | no `enablingTool` on six rejection codes |
| WA-05 | Confirmed | opening setbacks opt-in; caller distances accepted to 1,000 m |
| WA-06 | Corrected | still true; severity Low -> Medium (extra full allocation year) |
| WA-07 | Confirmed | NAV = acres × 1,000¢ only |
| WA-08 | Confirmed | both helpers have production callers |
| WA-09 | Confirmed | `acres` validated, echoed in `ignoredArgs`, not priced |
| WA-10 | Confirmed | only current-stage advice exposed |
| NEW-01 | New | purchased right bypasses parcel capability |

Counts: confirmed 9 / corrected 1 / invalidated 0 / new 1. Verdict unchanged: Partially functional.
