# Findings and fixes — river surface right

Re-derived from current source. Severity: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

Finding IDs keep the historical WATER-* / RS-* labels where they map; new current findings use RS-*.

## RS-02 / WATER-A — High — free implicit well right bypasses the purchased surface right (source-verified)

- **Where:** `src/farmbench/engine/water-rights.ts#ensureFieldWater:257-293` and `#defaultRight:216-228` / `#defaultWell:231-243`. Any field whose parcel features include `irrigation_pivot` or `home_yard` (`#parcelSupportsIrrigation:185-193`) gets a lazily created `WR-<fieldId>` well right (25 ML/yr, priorityYear = current year) plus a `WELL-<fieldId>` well, with **no tool call and no cash posting**. It is not the old 3,000 LPM gusher: `#defaultWellCapacityLpm:165-172` derives ~47.6 LPM from 25 ML spread over 365 days, capped at `DEFAULT_WELL_FLOW_LPM`.
- **Why it matters:** the agent can irrigate all season without buying `river_surface_right`, so the 80 ML/420 LPM capacity advantage and its 282,000¢ price are optional. The acquisition → settlement loop for this entity is reachable but not required. This is the prompt's RS-02 and the prior WATER-A, re-verified as open.
- **Fix:** in `ensureFieldWater`, do not fabricate a usable right/well; return `undefined` until `buy_water_right` has stamped a right (or make the implicit right a tiny, non-irrigating stock-water allowance that `checkIrrigationFeasibility` rejects with `NO_WATER_RIGHT`). Concretely, gate the `right === undefined` branch at `water-rights.ts:275-278` on a purchased marker and keep `defaultRight`/`defaultWell` for legacy fixtures only.
- **Positive regression:** a never-purchased pivot field's `irrigate_field` is refused with `NO_WATER_RIGHT` and an `enablingTool: buy_water_right`; buying `river_surface_right` flips the same call to OK with 80 ML/315 LPM design capacity.
- **Negative regression:** a field with no parcel features and no purchase stays refused (no hidden state), and a purchased right still survives without parcel features.

## RS-03 — High — agent-facing capacity under drought uses the well curve for a surface right (source-verified)

- **Where:** `src/farmbench/tools/registry/water.ts:236-240` calls `wellCapacityMm(well, field.acres, severity)` **without** the `sourceType` argument, so the observed `wellCapacityMmAtAcres` uses the well cut (`1 − 0.25·severity`). `src/farmbench/engine/observe-alerts.ts:3810-3818` in `fieldDecisionProjection` repeats the same omission for `waterService.flowPerHour`, even though the same function's `sourceViews` (`:3487-3495`) and `get_water_status.sources` (`water.ts:161-189`) correctly use `waterSourceDailyCapacityLpm` (surface cutoff).
- **Why it matters:** `wellCapacityMm` (`water-rights.ts:366-383`) applies the drought cut selected by `droughtAvailabilityForSource(right.sourceType)`; at severity 0.30 a surface right delivers `315 × (1 − 0.30/0.475) ≈ 116 LPM`, but both readouts advertise `315 × 0.925 ≈ 291 LPM` — about 2.5× the real pass. The agent sizes irrigations that feasibility (`water-rights.ts:824-830`) and settlement (`:1801-1806`) later clamp or refuse with `WELL_CAPACITY_EXCEEDED` / `IRRIGATION_CAPACITY_CLAMPED`. The observation is labelled advisory, but it is materially wrong rather than merely noisy.
- **Fix:** pass the field's held right source type at both call sites: `wellCapacityMm(well, field.acres, severity, fieldRight?.sourceType)` in `water.ts:237` and `wellCapacityMm(serviceWell, field.acres, droughtSeverity, serviceRight?.sourceType)` in `observe-alerts.ts:3812`.
- **Positive regression:** on river_surface_right at severity 0.30, `get_water_status.fields[].wellCapacityMmAtAcres` and `fieldDecision.waterService.flowPerHour` both match the settlement capacity (~116 LPM), and a 1 mm probe agrees with a real pass.
- **Negative regression:** a well right still shows the 25% cut (0.925 availability at severity 0.30); changing no source type leaves all numbers byte-identical.

## RS-04 — Medium — 1-year purchase is a large NAV loss with no resale path; economic viability unverified (source-verified arithmetic)

- **Where:** `src/farmbench/tools/registry/water.ts:368-372` prices `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000`; for `river_surface_right` on 40 acres, 1 year = 80×2,500 + 420×100 + 40×1,000 = **282,000¢**. `src/farmbench/engine/scoring.ts#waterRightCapitalCents:390-402` credits only `acres × 1,000 = 40,000¢`, zeroed on expiry and haircut 0.7 on forced liquidation (`FORCED_LIQUIDATION_HAIRCUTS.waterRights`). No `sell_water_right` tool or resale helper exists.
- **Why it matters:** buying the right immediately removes ~242,000¢ of NAV before any yield effect. Energy is negligible (0.9 kWh/ML ÷ 0.65 ÷ × 11¢/kWh ≈ 15.2¢/ML settled, ~1,218¢ for 80 ML), so the purchase must be repaid by incremental yield from the 80 ML/315 LPM capacity. No source authority quantifies that yield or provides a sale outlet. This is an economic viability caveat, not a state-corruption defect; a single seed cannot establish entity profitability.
- **Fix:** either add a state-derived resale/release path for water rights, or recalibrate `WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE` toward the purchase basis and publish the payback assumption in `get_water_status`. Do **not** change the handler price formula to match NAV without a catalog authority.
- **Positive regression:** a purchased right can be released/recouped through a registered tool, or the status readout discloses a payback estimate derived from the energy/price catalogs.
- **Negative regression:** an unheld field's NAV remains unchanged and no resale tool mints cash from nothing.

## RS-05 — Low — `get_water_status` planned-energy arguments are not on the provider/read schema (source-verified)

- **Where:** `src/farmbench/tools/registry/water.ts:127-128` reads `plannedMm`/`plannedAcres`; `src/farmbench/tools/input-schema-fallbacks.json#TOOL_ARG_KEYS_BY_NAME.get_water_status` lists only the generic identity/filter/paging keys, and `get_water_status` is a read tool narrowed by `readToolArgKeys` (`registry.ts:761-769`).
- **Why it matters:** a native schema-driven provider cannot send the two arguments that unlock `projectedEnergyCostCents` (`water.ts:261-273`); the projected energy branch is effectively internal-only.
- **Fix:** add `plannedMm`/`plannedAcres` (and `planned_mm`/`planned_acres` aliases) to `TOOL_ARG_KEYS_BY_NAME.get_water_status` and to `readToolArgKeys` allowance, or delete the dead branch and its `projectedEnergyAdvisory` field.
- **Positive regression:** a provider call with `plannedMm: 10, plannedAcres: 40` returns `projectedEnergyCostCents` for a surface right at the 11¢ tariff.
- **Negative regression:** an ordinary status read (no planned args) omits the field exactly as today.

## RS-06 — Low — `frostHarvestGateForField` advertised as a live field/perennial frost gate has no production caller (source-verified)

- **Where:** `src/farmbench/engine/water-operations.ts#frostHarvestGateForField:810-842` plus its parity assertion; repo-wide grep finds no caller in `src/farmbench`. `lat.md/weather.md:27` and `lat.md/crops.md:152,167` present it as the delegated field/block frost gate. Live harvest gates call `frostHarvestGate` directly (`tools/registry-work-orders.ts:1087`, `tools/registry-work-order-harvest.ts:533`). Peripheral to the surface right, but listed in the prompt's implementation notes.
- **Fix:** route the two live harvest gates through `frostHarvestGateForField(field, forecast, override)`, or downgrade the doc claim to "advisory helper, no settlement caller".
- **Positive regression:** a frosty harvest on a field with a hardiness-table crop is refused with the field buffer and a named enabling tool.
- **Negative regression:** a normal-day harvest is never falsely blocked.

## RS-07 — Low — `reclaimed` drought branch has no catalog row (source-verified)

- **Where:** `catalog/water.ts#waterSourceDroughtAvailability:75` and `water-rights.ts#droughtAvailabilityForSource:156-158` implement `1 − 0.1·severity` for `reclaimed`; `catalog/data/water/water.json` ships only `domestic_well` and `river_surface_right`.
- **Why it matters:** docs advertise a reclaimed 10% cut and a 10¢/kWh tariff that no discoverable source exposes. Advisory only; no current loop is broken.
- **Fix:** either add a catalog-backed reclaimed source (with schema/provenance row) or mark the branch as a reserved extrapolation in `catalog-domains.md`.
- **Positive regression:** a reclaimed source id is discoverable through `get_water_status` and obeys the 10% cut.
- **Negative regression:** no change to the two shipped sources' hashes or drought curves.

## Resolved since prior audit (do not re-report as open)

| Prior id | Status | Current source evidence |
|---|---|---|
| WATER-B / re-buy resets usage | **Resolved** | `water-rights.ts:330` preserves `usedMl`, clamped to the new limit |
| WATER-C / RS-01 surface cutoff on held right | **Resolved** | `water-rights.ts:824-830` and `:1801-1806` pass `right.sourceType` into `wellCapacityMm`; cut applied at feasibility and settlement |
| WATER-D / expiry not observable | **Resolved** | `observe-alerts.ts:3833-3881` publishes expiry, `WATER_RIGHT_EXPIRED`, sentence and enabling tool; `fieldWaterBudgetView` is a live observability reader |
| WATER-E / 11¢ surface tariff | **Resolved** | `water.ts:452-460` stamps catalog tariff; `water-rights.ts:1920-1932` settles with it (11 fallback) |
| WATER-F / live vs advisory stress | **Resolved** | `yield.ts#waterStressFactor` has no production caller; `soil.ts#waterStress` is live; `yield.ts#etDeficitYieldFactor` prices live water stress |
| WF-02 | **Resolved** | `fieldSetbackDistancesFromFeatures` (`water-rights.ts:1503`) feeds `set_field_setbacks` and settlement |
| RESOLVED-1/2/4 | **Hold** | burst feasibility + `repair_burst_pipe`; live `frostGuardActiveOn` in `advanceWaterOpsNight`; `applyWinteriseCompletion` wired in `registry-work-orders.ts:2583` and `crop-completion.ts:1773` |
| RS-02 / WATER-A | **Still open** | re-reported as RS-02 above |

## Verification posture

All findings are **source-verified**. No positive/negative regression scenario was executed: the operator forbade tests and no dispatcher probe was authorized. Runtime success is not claimed.
