# Prompt: The drought well-capacity irrigation-supply farmer

Audit report for `prompts/environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.md`.
Re-derived from the current tree, the required `lat.md` docs and fixed-seed dispatcher
probes on 2026-12-29. No live model provider was called.

## Verdict

**Complete — the drought→capacity→feasibility loop is live and consequential through the
public dispatcher, and the drought year now prices all three promised effects: discounted
well capacity, higher pumping energy, and a yield penalty on the shipped zoned default
layout.**

All findings from the 2026-12-29 audit are implemented and verified; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).

Live and consequential (`runtime-probed`):

- **Orientation** — `get_water_status` and `get_observation` publish the active drought
  severity, the drought-discounted well capacity (`wellCapacityMmAtAcres` 1.228 → 0.921 mm
  on a 40-acre domestic well at seed 1), the availability factor (1.0 → 0.75) and the
  pumping tariff before any order is created. The per-field `droughtSeverity` is derived
  from state, not a caller label.
- **Severity** — `droughtSeverityForState` reads the active `drought` event's severity band
  (low 0.4 / medium 0.7 / high 1.0), returns 0 when no event is active or the event has
  expired, and no public tool accepts a caller-supplied severity (`irrigate_field` with
  `droughtSeverity: 0` is rejected by the closed schema).
- **Feasibility** — `checkIrrigationFeasibility` (shared by `irrigate_field`,
  `schedule_irrigation`, `schedule_fertigation` via `assertIrrigationOrderGates`) refuses a
  1.0 mm pass under a high-severity drought with `WELL_CAPACITY_EXCEEDED`,
  `remainingCapacityMm: 0.9207`, `suggestedMm: 0.92` and `enablingTool: 'irrigate_field'`,
  while the same pass on the same valid 25 ML right is accepted without the event. A 0.5 mm
  pass under the cap is accepted. A pre-existing order is clamped at settlement and
  disclosed with `IRRIGATION_CAPACITY_CLAMPED`.
- **Energy billing** — one balanced `utilities`/`cash` posting per settled pass, for the
  delivered (clamped) litres only; `computeNav` sees the cash reduction once.

Broken / missing at audit time — all now implemented and verified (`runtime-probed`):

- The **pumping energy now rises under drought** (F-02): `DROUGHT_ENERGY_UPLIFT_PCT` = 35%
  is applied through `droughtEnergyUpliftFactor` in settlement, the `get_water_status`
  projection and the observation readouts. The seed-1 probe's same 0.5 mm pass went from
  0.224134 → 0.302580 kWh (3 → 4 cents) and `settledCostCentsPerMl` from 33.23 → 44.86.
- On the **shipped default zoned layout** the drought ET deficit now reaches stand quality
  (F-01): `qualityForZone` calls `etWaterQualityFactor` with the zone crop coefficient.
  The seed-13 probe's zoned arm drops 0.93416 → 0.85195 (−0.08221 quality, −$399.10
  revenue over 8 phases), and the whole-field counterfactual still drops 0.58332 → 0.35391.
- `get_water_status` now publishes an `inputSchema` admitting `plannedMm`/`plannedAcres`,
  so the documented projected energy cost is reachable and malformed arguments are still
  rejected (F-03).
- A "Multi-year drought" climate regime raises supply severity through
  `droughtSeverityForState` (`0.4 + 0.6 × severity`) without needing an active event (F-04).
- The stale `WF-08` unit test is repaired: the well fixture asserts the 0.75 cut and a
  surface-right fixture asserts the source-graded zero capacity at severity 1 (F-05).
- The observation now publishes the discounted well capacity and settled per-ML tariff
  beside the design/tariff fields (F-06).

## Economic result

Fixed seed 13 (which naturally rolls the catalog drought event on day 127 evening),
dispatcher-created 40-acre corn field at flowering, 7-day (28-phase) window, $4.60/bu corn.
The table below is the pre-implementation audit snapshot; post-implementation re-runs are
in [verification.md](verification.md#post-implementation-targeted-commands).

| Arm | Avg stand quality | Yield bu/ac | Revenue |
|---|---|---|---|
| Whole-field, no drought | 0.58332 | 15.391 | $2,831.95 |
| Whole-field, high drought | 0.35391 | 9.338 | $1,718.22 |
| Zoned (default), no drought | 0.95081 | 25.088 | $4,616.14 |
| Zoned (default), high drought | 0.95081 | 25.088 | $4,616.14 |

Post-implementation, pumping energy for the same 0.5 mm pass is 4 cents under drought
versus 3 cents without (0.302580 vs 0.224134 kWh), and the zoned default arm now carries a
drought yield penalty (0.93416 → 0.85195 quality over 8 phases).

## Evidence classes

| Class | Meaning |
|---|---|
| `runtime-probed` | Executed against the current tree through the public dispatcher or named engine functions. |
| `source-verified` | Read directly in the current `src/` file named in the text. |
| `doc-verified` | Read directly in the current `lat.md/` file named in the text. |
| `not-probed` | Asserted from source only; no runtime run in this pass. |

Probe scripts and raw output:

- `probes/probe-readout-gates-energy.seed1.ts` → `probes/probe-readout-gates-energy.seed1.out`
- `probes/probe-profit.seed13.ts` → `probes/probe-profit.seed13.out`

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-severity.md](02-severity.md)
- [03-feasibility.md](03-feasibility.md)
- [04-energy.md](04-energy.md)
- [05-profit.md](05-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Every stage was probed through `createRun` → `createSession` → `invokeTool` on a fixed
  seed, plus the named engine helpers (`droughtSeverityForState`, `wellCapacityMm`,
  `checkIrrigationFeasibility`, `irrigationEnergyKwh`, `irrigationEnergyCostCents`,
  `applyIrrigateCompletion`, `computeNav`).
- Seed 1 has no natural drought event in year 0, so the settlement-bound arms stamp the
  exact `drought` `EventState` shape the engine's event system emits (28 ticks, severity
  band matching the catalog row).
- Seed 13's natural drought roll (day 127 evening) is verified with the same RNG formula
  the event system uses.
- A full 1460-phase dispatcher year is not feasible in the sandbox (~1.5 s/phase); the
  profit stage uses a 28-phase flowering window on the real engine tick and prices the
  realized stand quality with the real `harvestedYield`/`biologicalYield` helpers.
- Scope stayed inside the water/supply/energy/yield lens; weather, physics and scoring
  constants were not modified.
