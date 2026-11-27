# Findings and fixes — `river_surface_right`

Severity-ranked, **source-verified** against current `src/farmbench`. Source-only audit: no `bun test`, full check chain, dispatcher probe or live provider. Frame: seed 7, `standard`, default irrigated farm with no right, 365-day horizon; no runtime success claimed.

## RW-01 — Setback efficacy gate has no distance producer on the irrigation path [Medium]

- **Evidence**: `engine/water-rights.ts#fieldWaterSetbackCheck:1035–1071` applies a 0.7 efficacy factor for `distanceToWellM < 30 && mm > 15`, `distanceToWaterM < 10 && mm > 20`, and `distanceToHouseM < 15 && mm > 25`. It is consumed at settlement (`applyIrrigateCompletion:1186–1199`) and at order time (`tools/registry/field-work-irrigation-gates.ts:85`), but all three inputs are optional `field.distanceTo*M` values with no writer in the water tool path.
- **Impact**: for a surface right — where ditch/runoff routing is the defining environmental risk — the published setback penalty is inert by default and not observable through `get_water_status`.
- **Exact fix**: derive the distances from parcel/catalog geometry when a field is created and expose them in `get_water_status`, or accept them as state-validated arguments on `irrigate_field` with the thresholds published.
- **Positive regression**: irrigating 25 mm within 10 m of water posts effective water at 0.7 with a `runoff_routing` warning.
- **Negative regression**: a field beyond all thresholds gets full efficacy and no setback warning.

## RW-02 — Surface-right NAV residual ignores purchase price [Medium]

- **Evidence**: `engine/scoring.ts#waterRightCapitalCents:242–245` values every right at `acres × 1,000¢`. A surface right purchase debits `land` by `80×2,500 + 420×100 + acres×1,000 = 242,000¢` for 40 acres (`tools/registry/water.ts:251–255, 344–352`), while NAV adds only 40,000¢.
- **Impact**: buying the high-capacity surface right destroys roughly 202,000¢ of NAV immediately, which is material to an agent choosing between river and well.
- **Exact fix**: store the purchase price on `WaterAllocationState` and amortise it over `years`/`expiresYearIndex` in `computeNav`, or align the flat residual with the catalog rate basis.
- **Positive regression**: NAV before/after purchase changes only by the documented transaction/amortisation amount.
- **Negative regression**: an expired right contributes zero NAV and is not double-counted.

## RW-03 — Status cost readout omits the right purchase cost [Low]

- **Evidence**: `tools/registry/water.ts#get_water_status:161` publishes `costCentsPerMl = waterSourceCostCents(source, 1)`, which is only `energy_kwh_per_ml × energy_cost_cents_per_kwh` (`catalog/water.ts:82–92`) = 9.9¢ for the river. The one-time `buy_water_right` price (`water.ts:251–255`) is not amortised into this figure.
- **Impact**: an agent comparing river vs well may under-estimate the surface right's total cost.
- **Exact fix**: add `purchaseCentsPerMlAmortised` to the source row in `get_water_status`, derived from the published price formula and `years`.
- **Positive regression**: the readout shows both energy and amortised purchase cost, and `selectWaterSource` still picks the deliverable cheapest source.
- **Negative regression**: a drought-unavailable surface source shows zero availability and is not recommended.

## RW-04 — `fieldWaterBudgetView` is not advisory-only [Low]

- **Evidence**: live caller at `tools/registry/observability.ts:560`; prompt note says no production caller.
- **Impact**: doc drift only; the reader is real and discloses rights/remaining/window advice.
- **Exact fix**: documentation-only correction in the prompt/`lat.md`.
- **Positive regression**: field observability reports rights and winterisation from state.
- **Negative regression**: a field with no right reports zeros.

## Verified-correct boundaries (not findings)

- `river_surface_right` catalog values, duplicate-id guard and reliability clamp (water.json, catalog/water.ts).
- Surface cutoff 0.475 and `buy_water_right`'s `SOURCE_UNAVAILABLE_DROUGHT` rejection; deterministic `selectWaterSource` ordering; 11¢/kWh tariff carried to settlement.
- All seven feasibility codes and their non-destructive early returns.
- Frost/winterisation/burst/setback/drainage helpers have live callers; burst repair posts 65,000¢ once.
- No fixed-seed 365-day run, drought probe or second-season replay was executed; economic outcomes are **not verifiable**.
