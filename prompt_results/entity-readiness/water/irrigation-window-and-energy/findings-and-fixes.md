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
- **Re-verified:** `src/farmbench/engine/water-rights.ts:283-298` (`wellCapacityMm` applies `1 - severity*0.25` to every source), used at `:746-749` and `:1671-1679`; surface cutoff `src/farmbench/catalog/water.ts:63-79` (source-verified).

---

## WI-02 — Free legacy right and 3,000 LPM well on `irrigation_pivot`/`home_yard` parcels bypasses acquisition

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:195`, `:139`, `:154`, `:82`; `src/farmbench/catalog/data/parcels.json:12`, `:45`
- **Why it matters:** On supported parcels with no right, a free 25 ML / 3,000 LPM well is synthesized. Scheduling then uses a source far larger than either catalog source without the agent buying one, so the stage-weighted economics are not the catalog economics.
- **Exact fix:** Return `undefined` (→ `NO_WATER_RIGHT`) unless a purchased right exists, or cap any implied legacy right to the parcel's catalog source and disclose it.
- **Positive regression:** Pivot field with no purchase is refused; no 3,000 LPM well in status.
- **Negative regression:** A purchased right yields exactly one well at the purchased capacity.
- **Re-verified:** `src/farmbench/engine/water-rights.ts:139-163` (`defaultRight` 25 ML, `defaultWell` 3,000 LPM), `:195-198`; `src/farmbench/catalog/data/parcels.json:12` (`home_yard`), `:45` (`irrigation_pivot`) (source-verified).

---

## WI-03 — Re-buying a right resets `usedMl` to 0 within the same crop year

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:242`, `:262`; `src/farmbench/tools/registry/water.ts:370`
- **Why it matters:** Re-purchase refreshes the annual allocation, so a scheduling season can draw more than the permitted ML for the purchase price.
- **Exact fix:** Treat a re-buy as a renewal: keep `usedMl` within the same `yearIndex` (or reject `RIGHT_ALREADY_HELD`) and only extend expiry.
- **Positive regression:** Use 10 ML, re-buy → remaining unchanged.
- **Negative regression:** The next crop year resets once via `normalizeWater`.
- **Re-verified:** `src/farmbench/engine/water-rights.ts:242-250` (`usedMl: 0` on every re-buy), `src/farmbench/tools/registry/water.ts:370-378` (source-verified).

---

## WI-04 — `get_water_status` advertises catalog cost/ML but settlement divides by 0.65 pump efficiency

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:169`; `src/farmbench/catalog/water.ts:82`; `src/farmbench/engine/water-rights.ts:785`, `:800`, `:255`
- **Why it matters:** The scheduling agent budgets from 22¢/ML (well) or 10¢/ML (surface) but is billed 33¢/ML or 15¢/ML. The per-mm cost the agent computes is ~35% low.
- **Exact fix:** Publish `energy_kwh_per_ml / pumpEfficiency × ¢/kWh` (or expose `pumpEfficiency`) beside `costCentsPerMl`.
- **Positive regression:** Status cost per ML equals settled cost per ML for the same volume.
- **Negative regression:** Efficiency 1 leaves the catalog figure unchanged.
- **Re-verified:** `src/farmbench/tools/registry/water.ts:169`; `src/farmbench/catalog/water.ts:82-92`; `src/farmbench/engine/water-rights.ts:785-797` (energy divided by `pumpEfficiency`), `:800-816`, `:1779-1791` (source-verified).

---

## WI-05 (Medium, scope corrected) — Feasibility rejections omit an enabling tool

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work-irrigation-gates.ts:82-84`; codes `src/farmbench/engine/water-rights.ts:678-761`
- **Why it matters:** `WATER_RIGHT_EXCEEDED` and `WELL_CAPACITY_EXCEEDED` are exactly the scheduling guard paths, yet they do not tell the agent to wait, buy a right, or test the well.
- **Exact fix:** Add `enablingTool` per code (as burst already does at `:1104`).
- **Positive regression:** Each rejection carries a registered enabling tool.
- **Negative regression:** Successful scheduling is unchanged.
- **Scope correction:** every failed code returned by `checkIrrigationFeasibility` lacks `enablingTool` (`src/farmbench/engine/water-rights.ts:678-761`) - `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` - not only the two named; `PIPE_BURST_ACTIVE` is the only code that carries one (`:1093-1106`). Same defect and fix as RS-06 in `river-surface-right`; apply once in the engine result data so both reports' callers inherit it.

---

## WI-06 — Setback gate is opt-in at opening and caller-selectable afterwards

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scenario.ts:694`; `src/farmbench/tools/registry/water.ts:521`; consumed `src/farmbench/engine/water-rights.ts:1735`
- **Why it matters:** Without opening distances, a pass delivers at efficacy 1; the agent can also set the distances itself. The 0.7 efficacy that the settlement claims to apply is therefore not reliably applied.
- **Exact fix:** Always seed from `parcelSetbackDistances`; constrain caller writes to the parcel catalog or take the tighter value.
- **Positive regression:** Default opening stamps distances; a 20 mm pass 10 m from the well delivers at 0.7.
- **Negative regression:** A far field delivers at efficacy 1.
- **Re-verified:** `src/farmbench/engine/scenario.ts:464-482` (returns `{}` when `setbackDistances` is omitted), `:694-702`; `src/farmbench/tools/registry/water.ts:521-626`; consumed at `src/farmbench/engine/water-rights.ts:1735-1748` (source-verified).

---

## WI-07 — Full `IRRIGATION_STAGE_WEIGHTS` table is not exposed

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:219`; `src/farmbench/engine/water-rights.ts:819`
- **Why it matters:** This entity is about scheduling by stage, but the agent only sees the current stand's weight and peak stage names, not the numeric weights of alternative stages, so it cannot trade "water now (0.7) vs wait for flowering (1.5)".
- **Exact fix:** Include the crop-filtered `IRRIGATION_STAGE_WEIGHTS` subset in `get_water_status` and in the advice payload.
- **Positive regression:** Status returns the numeric weights for the crop.
- **Negative regression:** The current-stage weight still matches the table.
- **Re-verified:** `src/farmbench/tools/registry/water.ts:219-223` (advice only, no numeric table); `src/farmbench/engine/water-rights.ts:819-832`, `:863-876` (source-verified).

---

## WI-08 — Right expiry is off by one crop year

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:199-204`, `:249`
- **Why it matters:** `<` instead of `<=` makes a 1-year right valid for two crop years.
- **Exact fix:** Use `expiresYearIndex <= yearIndex`, mirrored at `:1643`.
- **Positive regression:** 1-year right expires on day 1 of the next year.
- **Negative regression:** 2-year right remains valid through year 1.
- **Re-verified:** `src/farmbench/engine/water-rights.ts:199-204` (`<` check), `:249` (`expiresYearIndex = yearIndex + max(1, years)`), `:1643-1646` (same `<` in the expired-notice path) (source-verified).

---

## WI-09 — NAV water-right capital is flat per acre, ignoring source, limit and expiry

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scoring.ts:243`, `:218`
- **Why it matters:** Different sources/limits score identically and expired rights keep residual.
- **Exact fix:** Value from limit, capacity and remaining term; exclude expired rights.
- **Positive regression:** Higher-limit, longer-term right scores higher; expired = 0.
- **Negative regression:** Fresh right adds a bounded positive residual.
- **Re-verified:** `src/farmbench/engine/scoring.ts:218` (`WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE = 1_000`), `:241-247` (`waterRightCapitalCents` sums `acres × 1,000`) (source-verified).

---

## WI-10 — Stale prompt premise: `fieldWaterBudgetView` and `frostGuardActiveOn` have production callers

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observability.ts:597`; `src/farmbench/engine/water-operations.ts:434`; `src/farmbench/tools/registry/water-operations.ts:321`
- **Why it matters:** The guardrail calling them callerless would misclassify live code as advisory.
- **Exact fix:** Update the prompt/doc.
- **Positive regression:** Grep finds the callers.
- **Negative regression:** Removing them makes the grep empty.
- **Re-verified:** `src/farmbench/tools/registry/observability.ts:597`; `src/farmbench/engine/water-operations.ts:434`; `src/farmbench/tools/registry/water-operations.ts:321` (source-verified; grep for `fieldWaterBudgetView|frostGuardActiveOn` returns exactly these callers plus the two declarations).

---

## WI-11 — Caller-supplied `growthStage` overrides the persisted stand stage for stage weighting

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry-work-orders.ts:2242-2265` (accepts a caller `growthStage` string into `effectData.growthStage`); `src/farmbench/engine/water-rights.ts:1724-1726` (`irrigationStageWeight(field.cropStand?.cropId, effectData.growthStage ?? field.cropStand?.stage)`)
- **Why it matters:** The stage weight is a multiplier on effective soil water (1.5× at flowering vs 0.7× at emergence). Because the caller can name any stage, an agent can claim flowering weight at emergence, receiving up to ~2× more soil water per pumped mm and per cent of energy. It is bounded by field capacity but is a free, unverified economic advantage and contradicts the "persisted truth, not caller labels" gate.
- **Exact fix:** Ignore `effectData.growthStage` for settlement and always read `field.cropStand?.stage` (echo the caller value in `ignoredArgs`); or validate it against the persisted stage and refuse a mismatch.
- **Positive regression:** Passing `growthStage: 'flowering'` at emergence settles at 0.7 and echoes the ignored key in a `WATER_CALLER_INPUT_IGNORED` notice.
- **Negative regression:** At a genuine flowering stand, the 1.5 weight still applies without any caller argument.
- **Re-verified:** `src/farmbench/tools/registry-work-orders.ts:2242-2265`; `src/farmbench/engine/water-rights.ts:1724-1727` (source-verified). `growthStage` is not in `WATER_CALLER_INPUT_ALIASES` (`:1527-1541`), so it is not even echoed as ignored.

---

## New findings (enhancement pass)

### NEW-01 — Caller-supplied `uniformityPct` overrides the persisted pivot uniformity at settlement

- **Severity:** Medium (hidden state / caller-forged value)
- **Evidence class:** source-verified
- **Location:** accepted `src/farmbench/tools/registry-work-orders.ts:2225-2240`, written into `effectData` at `:2259-2262`; consumed `src/farmbench/engine/water-rights.ts:1728-1729` (`effectData.uniformityPct ?? field.pivotUniformityPct`)
- **Why it matters:** the pivot uniformity is persisted machine state (decayed by `engine/machinery-system.ts:1288-1292`, tuned by `engine/automation-effects.ts:393-406`, read by `inspect_pivot` at `tools/registry/field-work.ts:500-537`). The irrigation order accepts a caller value that replaces it for this pass, so an agent with a clogged pivot can pass `uniformityPct: 100` and get `uniformityFactor` 1 plus no `PIVOT_UNIFORMITY` notice, avoiding up to a 50% delivered-water penalty without walking or servicing the pivot. This is the same root cause as WI-11 (caller `effectData` overrides persisted truth) on a second key.
- **Exact fix:** ignore `effectData.uniformityPct` for settlement and always read `field.pivotUniformityPct` (echo the caller value in `ignoredArgs`); or validate it against the persisted value and refuse an improvement.
- **Positive regression:** `uniformityPct: 100` on a 60%-uniformity field settles with factor 0.85 and emits the `PIVOT_UNIFORMITY` notice; the ignored key is echoed.
- **Negative regression:** A genuine `inspect_pivot` reading of 100 followed by irrigation settles at factor 1 with no notice.

---

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| WI-01 | Confirmed (High) - `water-rights.ts:283-298`, `:746-749`, `:1671-1679` |
| WI-02 | Confirmed (High) - `water-rights.ts:139-163`, `:195-198`; `parcels.json:12,:45` |
| WI-03 | Confirmed (High) - `water-rights.ts:242-250`; `registry/water.ts:370-378` |
| WI-04 | Confirmed (Medium) - `registry/water.ts:169`; `water-rights.ts:785-797` |
| WI-05 | Corrected (Medium, scope) - all failed codes lack `enablingTool`; same as RS-06 |
| WI-06 | Confirmed (Medium) - `scenario.ts:464-482`, `:694-702`; `registry/water.ts:521-626` |
| WI-07 | Confirmed (Medium) - `registry/water.ts:219-223`; `water-rights.ts:819-832` |
| WI-08 | Confirmed (Low) - `water-rights.ts:199-204`, `:249`, `:1643-1646` |
| WI-09 | Confirmed (Low) - `scoring.ts:218`, `:241-247` |
| WI-10 | Confirmed (Low) - `observability.ts:597`; `water-operations.ts:434`; `registry/water-operations.ts:321` |
| WI-11 | Confirmed (High) - `registry-work-orders.ts:2242-2265`; `water-rights.ts:1724-1727` |
| NEW-01 | New (Medium) - caller `uniformityPct` overrides persisted pivot uniformity |

Totals: confirmed 10 · corrected 1 · invalidated 0 · superseded 0 · needs-runtime 0 · new 1.
Runtime not re-probed; every enhancement-pass claim above is source-verified.
