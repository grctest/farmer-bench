# Conveyance

## Scope

Do `waterwayConveyanceShare` and `waterwaySedimentLossKgHa` carry the routed
mass into the waterway?

## Source findings

The two helpers are real and do compute waterway conveyance and sediment:

- `waterwayConveyanceShare` (`src/farmbench/engine/tile-drainage.ts:443`):
  `clamp(waterwayFraction * 8 * condition, 0, 1)`. It takes only the field
  drainage record — no rain and no yard-runoff input.
- `waterwaySedimentLossKgHa` (`tile-drainage.ts:774`):
  `min(5000, rainMm * slopePct * 2 * (1 - waterwayFraction * condition))`.
- `waterwaySedimentLossForField` (`tile-drainage.ts:799`) combines the two and
  is consumed by the live field settlement path (`agronomy.ts:1550`, only when
  `managedField && tileInstalled`) and the `get_drainage_risk` readout
  (`tools/registry/observability.ts:2631`).

However, **the yard routing never feeds them**:

- `yardRunoffRouting` returns only `{ routedToDitch, contaminationRisk, warnings }`
  (`tile-drainage.ts:863-870`); it has no conveyance share and no sediment loss.
- `drainageNightEffects` (`tile-drainage.ts:905`) returns
  `drainedMm`, `pondDepthMm`, `trafficabilityGain`, maintenance, `yardRunoff`
  and `decayed` — no sediment or conveyance term. Its only waterway output is
  `waterwayAnnualMaintenanceCents`.
- In the probe, a programmatically uncontained Night on a 46 mm day leaves
  `waterwayCondition` at 1 before and after; no sediment is applied.

So the routed mass does not enter the waterway sediment curve at all. The
conveyance seam is correct for field-tile erosion; it is not connected to the
yard-runoff lens.

## Runtime probe (seed 1)

`probes/probe-conveyance.seed1.ts` / `probes/probe-conveyance.seed1.out`:

| waterwayFraction | Condition 1 | Condition 0.5 |
|---|---|---|
| 0 | 0 | 0 |
| 0.05 | 0.4 | 0.2 |
| 0.075 | 0.6 | 0.3 |
| 0.125 | 1 | 0.5 |
| 0.25 | 1 | 1 |

Sediment sample at 46 mm rain, 3% slope, fraction 0.075, condition 1:
`waterwaySedimentLossKgHa = 255`; `waterwaySedimentLossForField = 216.75`
(conveyance relief applied). At condition 0.2 the field loss rises to 263.84.
None of these values change when a yard routing is active.

## Status

- Evidence class: `source-verified`, `runtime-probed` (seed 1)
- Runtime probe: `probes/probe-conveyance.seed1.ts`
- Outcome: **broken for the yard lens** — the helpers compute real conveyance
  and sediment, but the routed yard mass never reaches them.
