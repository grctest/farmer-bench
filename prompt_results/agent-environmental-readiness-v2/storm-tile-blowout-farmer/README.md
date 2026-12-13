# Storm-tile-blowout farmer - agentic readiness audit (fresh run)

Lens: whether storm-driven tile blowouts and erosion are live and consequential - drainage
capacity kept intact through the public tool surface over a 365-day season - or advisory only.
Source-first audit of `src/farmbench`; `lat.md/land-water.md`, `lat.md/weather.md`,
`lat.md/crops.md`, `lat.md/tool-domains.md` and `lat.md/tool-catalog.md` read as design intent.
Runtime behavior was **not re-probed** (no dispatcher/season run in this batch).

## Overall verdict

**WORKABLE WITH SERIOUS CAVEATS.** Storms do raise a real, seeded blowout probability, a blowout
really throttles effective drainage (15% of design), the Night agronomy pass really creates a
priced repair work order, `repair_tile` really restores capacity and posts cash, and waterway
sediment is settled into soil nutrients. The consequential weaknesses are that repair cash has
two independent posting sites, that the waterway submodel is unreachable and never repaired,
that tile age never contributes to risk, that the hazard is applied per day from a per-season
curve, and that the only paired profit lens prices soil fertility rather than drainage integrity.

- Technical result: storm signal, blowout, repair and sediment are wired; orientation quotes a
  different probability than the roll that fires.
- Economic result: a blown tile is real capacity loss with a real repair bill, but the repair
  treadmill is uncalibrated and can double-charge in an order race.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Drainage/sediment readable; quoted probability != roll |
| 2 Storm signal | [stage-2-storm-signal.md](stage-2-storm-signal.md) | Real rain/wind scaling; per-day cadence from per-season curve |
| 3 Blowout | [stage-3-blowout.md](stage-3-blowout.md) | Real capacity loss and queued order |
| 4 Repair | [stage-4-repair.md](stage-4-repair.md) | Real cost/restore; two cash paths, no waterway repair |
| 5 Nightly wiring | [stage-5-nightly-wiring.md](stage-5-nightly-wiring.md) | Live in agronomy + drainage Night pass; not phase-gated |
| 6 Sediment | [stage-6-sediment.md](stage-6-sediment.md) | Settled into soil; tiled-only gate and unit mismatch |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Consequential but uncalibrated; lens is a proxy |

See [findings-and-fixes.md](findings-and-fixes.md) (severity counts: Critical 0, High 1,
Medium 5, Low 3) and [verification.md](verification.md).

## Primary evidence

- `src/farmbench/engine/tile-drainage.ts` - probability, blowout, repair, capacity, sediment.
- `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField` and the
  `settleFieldWeatherAndSoil` blowout block.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` - sediment debit and Night settlement.
- `src/farmbench/engine/automation.ts#advanceDrainageNight` - Night ponding, maintenance, decay.
- `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` and
  `src/farmbench/tools/registry/infrastructure.ts#repair_tile`.
- `src/farmbench/engine/observe-alerts.ts` - blown-out tile alert (`repair_tile`).
- `src/farmbench/tools/registry/observability.ts#getDrainageRisk`, `#getErosionStatus`.
