# Findings and fixes — domestic well

Evidence classes: **source-verified** (read in current source), **committed-artifact**, **runtime-probed** (none), **historical**.

---

## DW-01 — Free legacy right and 3,000 LPM well on `irrigation_pivot`/`home_yard` parcels bypasses acquisition

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:195` (`ensureFieldWater`), `:139` (`defaultRight`), `:154` (`defaultWell`), `:82` (`DEFAULT_WELL_FLOW_LPM = 3_000`)
- **Why it matters:** When a field has no right but its parcel features include `irrigation_pivot` or `home_yard`, `ensureFieldWater` lazily creates a 25 ML/yr right and a 3,000 LPM well for free. That is 20× the domestic well's 150 LPM and bypasses `buy_water_right` entirely. Parcels with those features exist (`src/farmbench/catalog/data/parcels.json:12`, `:45`). The acquisition loop is therefore optional on exactly the parcels that can irrigate.
- **Exact fix:** In `ensureFieldWater`, do not synthesize a right/well from parcel features. Require a purchased right (return `undefined` → `NO_WATER_RIGHT`), or cap any legacy implied right to the catalog source for the parcel feature (138 LPM domestic well) and mark it explicitly as legacy on the notice.
- **Positive regression:** On a `home_yard` field with no purchased right, `irrigate_field` returns `NO_WATER_RIGHT` (or a 138 LPM legacy well, if retained) and `get_water_status` shows no 3,000 LPM well.
- **Negative regression:** A field that *has* bought `domestic_well` keeps exactly one `WELL-<fieldId>` at 138 LPM and its 25 ML limit, unchanged by the fix.

---

## DW-02 (High -> High, wording corrected) — Re-buying a right resets `usedMl` to 0 within the same crop year

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:242` (`acquireWaterRight` builds `usedMl: 0`), `:262` (`rights: [...filter(id!==right.id), right]`); `src/farmbench/tools/registry/water.ts:370` (`buy_water_right` calls it with no existing-right guard)
- **Why it matters:** `buy_water_right` can be called again mid-season. The old right is replaced by a fresh one with `usedMl: 0`, so the annual allocation can be consumed again for the purchase price. This is an economic exploit (allocation mint) and also resets `expiresYearIndex`.
- **Re-verified:** `water-rights.ts:242-250` (fresh `usedMl: 0`), `:262-265` (replace), `tools/registry/water.ts:370-378` (no existing-right guard) (source-verified).
- **Correction:** the second allocation is paid for at the full right price (`water.ts:296-300`), so it is a paid bypass of the annual cap and a reset of `priorityYear`/expiry, not a free mint. It is still economically exploitable when 25 ML of irrigation is worth more than the 117,500¢ purchase price, hence High is retained.
- **Exact fix:** In `buy_water_right`, if a live right for `WR-/WELL-<fieldId>` exists, treat the call as a *renewal*: keep the higher of existing `usedMl` (or refuse until year end) and only extend `expiresYearIndex`; never zero usage within the same `yearIndex`. Alternatively reject with `RIGHT_ALREADY_HELD` and an `enablingTool`.
- **Positive regression:** Buy 25 ML, use 10 ML, buy again in the same year → `usedMl` is still 10 (or the call is rejected); `remainingLitres` does not jump back to 25 ML.
- **Negative regression:** In the next crop year, `normalizeWater` resets `usedMl` once and a renewal extends expiry without double-counting.

---

## DW-03 — `get_water_status` advertises catalog energy cost/ML but settlement divides by 0.65 pump efficiency

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** advertised `src/farmbench/tools/registry/water.ts:169` (`costCentsPerMl: waterSourceCostCents(source, 1)`), `src/farmbench/catalog/water.ts:82`; settled `src/farmbench/engine/water-rights.ts:785` (`irrigationEnergyKwh`, divides by `pumpEfficiency`), `:800`, `:255` (`pumpEfficiency: 0.65`)
- **Why it matters:** For `domestic_well` the status readout shows `round(1.8×12)=22¢/ML`, while the actual posted cost is `round(1.8/0.65×12)=33¢/ML` (about 51% higher). The agent cannot see the efficiency divisor from the catalog row, so its energy budget is systematically understated. The same holds for `river_surface_right` (10¢ vs 15¢).
- **Exact fix:** Publish the effective tariff as `energy_kwh_per_ml / pumpEfficiency × energy_cost_cents_per_kwh` (or expose `pumpEfficiency` beside `costCentsPerMl`), so the readout equals the settlement authority.
- **Positive regression:** `get_water_status.data.sources[domestic_well].costCentsPerMl` equals `irrigationEnergyCostCents({mm, acres, well}) / megalitres` for the same volume.
- **Negative regression:** A well with `pumpEfficiency = 1` still reports 22¢/ML and settles 22¢/ML.

---

## DW-04 — Irrigation feasibility rejections omit an enabling tool

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/field-work-irrigation-gates.ts:82-84`; rejection data at `src/farmbench/engine/water-rights.ts:678-761` (`NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`)
- **Why it matters:** The codes are specific and non-destructive (no state write on failure), but none carries `enablingTool`, so the agent is not told to call `buy_water_right`, wait for the allocation reset, or schedule differently. Only the burst gate carries `enablingTool: 'repair_burst_pipe'` (`water-rights.ts:1104`).
- **Exact fix:** Attach `enablingTool` per code in `checkIrrigationFeasibility` data (e.g. `NO_WATER_RIGHT`/`WATER_RIGHT_EXCEEDED` → `buy_water_right`, `WELL_CAPACITY_EXCEEDED` → `test_well`/wait, `SOIL_SATURATED` → wait, `PIPE_BURST_ACTIVE` → `repair_burst_pipe`).
- **Positive regression:** Each rejection result contains a non-empty `enablingTool` naming a registered tool.
- **Negative regression:** A successful order is unchanged and still returns `OK`.

---

## DW-05 — Setback gate is opt-in at opening and caller-selectable afterwards

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scenario.ts:694` (distances only applied when `options.setbackDistances !== undefined`), `src/farmbench/tools/registry/water.ts:521` (`set_field_setbacks` writes caller-chosen `distanceTo*`), consumed at `src/farmbench/engine/water-rights.ts:1735` and `field-work-irrigation-gates.ts:85`
- **Re-verified:** opening opt-in `scenario.ts:694-701`; the tool now defaults omitted distances to the parcel catalog (`water.ts:592-605`) but any caller-supplied number still overrides it and is stamped `source: 'caller'` (`:623-624`); settlement applies `setback.efficacyFactor` (`water-rights.ts:1735-1748`) (source-verified).
- **Why it matters:** Unless the opening passes `setbackDistances`, fields carry no distances; the order gate then only warns `setback_unknown` and delivers at efficacy 1. The agent can also raise the distances itself via `set_field_setbacks`, defeating the wellhead/stream/house setback check. The gate exists but is not reliably enforced.
- **Exact fix:** In `scenario.ts`, always seed distances from `parcelSetbackDistances(lease.features)` and let options override. In `set_field_setbacks`, validate against the parcel catalog (or mark `source` and have the settlement use the tighter of catalog and caller value).
- **Positive regression:** Opening without options still stamps `distanceToWellM` etc.; a 20 mm pass at 10 m from the well yields `setback_breach` and 0.7 efficacy.
- **Negative regression:** A field far from all features (60/60/60) delivers at efficacy 1 with no warning.

---

## DW-06 — Right expiry is off by one crop year

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/water-rights.ts:199-204` (`expiresYearIndex < yearIndex` returns undefined), `:249` (`expiresYearIndex = yearIndex + max(1, years)`)
- **Why it matters:** A 1-year right bought in year 0 (`expiresYearIndex = 1`) is still accepted in year 1, so it lasts two crop years. This weakens the "renew before expiry" loop and the economic reconciliation.
- **Exact fix:** Compare `expiresYearIndex <= yearIndex` (and mirror in the notice/`WATER_RIGHT_EXPIRED` path at `:1643`).
- **Positive regression:** A 1-year right bought in year 0 is expired on the first day of year 1.
- **Negative regression:** A 2-year right remains valid through year 1 and expires in year 2.

---

## DW-07 — NAV water-right capital is flat per acre, ignoring source, limit and expiry

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/scoring.ts:243` (`waterRightCapitalCents`), `:218` (`WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE = 1_000`)
- **Why it matters:** A 150 LPM / 25 ML domestic well and a 420 LPM / 80 ML surface right on the same acres score identically, and an expired right keeps its full residual. NAV does not reflect the asset the agent paid for.
- **Exact fix:** Value from `annualLimitMl`, `capacityLpm` and remaining `expiresYearIndex - yearIndex`, and exclude expired rights.
- **Positive regression:** A right with 1 year remaining and 80 ML scores higher than a 25 ML right on the same acres, and an expired right scores 0.
- **Negative regression:** A fresh 1-year domestic-well right still adds its bounded residual.

---

## DW-08 — Stale prompt premise: `fieldWaterBudgetView` and `frostGuardActiveOn` do have production callers

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observability.ts:597` (`fieldWaterBudgetView`), `src/farmbench/engine/water-operations.ts:434` and `src/farmbench/tools/registry/water-operations.ts:321` (`frostGuardActiveOn`)
- **Why it matters:** The prompt/section-5 guardrail says these have no production callers and must be treated as advisory. That is no longer true; repeating it would misclassify live code as dead.
- **Exact fix:** Update the prompt/doc text to name the callers above.
- **Positive regression:** `grep -rn fieldWaterBudgetView src/farmbench` finds the observability caller.
- **Negative regression:** Removing the caller makes the grep empty and the advisory label correct again.

---

## DW-09 — `get_water_status` does not expose the full stage-weight table

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/water.ts:219` (only `irrigationWindowAdvice(...)` for the current stand), `src/farmbench/engine/water-rights.ts:819` (`IRRIGATION_STAGE_WEIGHTS`)
- **Why it matters:** The agent sees the current weight and peak stage names for its crop, but not the numeric weights of the other stages, so it cannot compare "wait for flowering (1.5) vs water now (0.7)" from the status tool.
- **Exact fix:** Include `IRRIGATION_STAGE_WEIGHTS` (or the crop-filtered subset) in `get_water_status` output.
- **Positive regression:** Status returns `{ 'corn:flowering': 1.5, 'corn:grain_fill': 1.25, ... }`.
- **Negative regression:** Advice weight for the current stage still matches the table entry.

---

## New findings (enhancement pass)

None. The enhancement pass re-derived DW-01..DW-09 at their cited symbols and found no additional
source-verified defect in this entity's area.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| DW-01 | Confirmed (High): `ensureFieldWater` `:195-198`, default well `:154-162` (3,000 LPM) |
| DW-02 | Confirmed (High); wording corrected: paid cap bypass, not a free mint |
| DW-03 | Confirmed (Medium): status 22¢/ML vs settled 33¢/ML at 0.65 efficiency |
| DW-04 | Confirmed (Medium): only the burst gate carries `enablingTool` (`water-rights.ts:1104`) |
| DW-05 | Confirmed (Medium); caller override remains, tool now defaults to parcel catalog |
| DW-06 | Confirmed (Low): `expiresYearIndex < yearIndex` at `:199-204` |
| DW-07 | Confirmed (Low): flat `acres × 1,000¢`, no expiry filter (`scoring.ts:243-249`) |
| DW-08 | Confirmed (Low): `fieldWaterBudgetView` caller `observability.ts:597`; `frostGuardActiveOn` callers `water-operations.ts:434`, `tools/registry/water-operations.ts:321` |
| DW-09 | Confirmed (Low): only current-stage advice exposed (`tools/registry/water.ts:219-223`) |

Enhanced counts: **0 Critical · 2 High · 3 Medium · 4 Low** (confirmed 9 / corrected 0 / invalidated 0 / new 0).
Note: the report's NAV figures are pre-haircut; scored NAV applies `waterRights: 0.7`
(`scoring.ts:812`), so the 400¢ right residual contributes 280¢.
