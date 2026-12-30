# Orientation

## Scope

Does the yard readout expose containment state, ditch proximity and the last
rain event?

## What the public read path exposes

Probed on seed 1 through the dispatcher
([probes/probe-orientation.seed1.ts](probes/probe-orientation.seed1.ts), output
in `probes/probe-orientation.seed1.out`):

- `get_observation` per-field block exposes `rainMmLast24h`, `rainMmLast48h`,
  `seasonPrecipMm`, `pondDepthMm`, `waterwayConditionPct` and `tileInstalled`.
  The top-level `weather` block exposes today's `precipMm`, `isWetDay` and
  `meteorologicalSeason`. So **field-level rain is exposed**.
- `get_drainage_status` returns `rainMm`, `windMs` and a per-field
  tile/blowout/condition/effective-drainage/blowout-probability row.
- `get_drainage_risk` returns WFPS, ponding, tile condition, `waterwayConditionPct`
  and `sedimentLossKgHa` for a field.
- `get_community` lists 7 neighbours including the water-body neighbour, with
  `distanceKm` and `waterBody`.

## What is missing for the yard lens

1. **No containment state.** `FarmState` has no yard/containment record and the
   observation field row has no key matching `contain`, `yard` or `ditch`
   (`observationHasContainment: false` in the probe). Nothing persists whether
   the yard is contained.
2. **No containment tool.** Of 520 tools, 0 match `/yard|ditch|runoff/`, and the
   only containment-named tool is `contain_spill`, which operates on a spill id.
   There is no way for an agent to contain or un-contain a yard.
3. **No ditch proximity for the yard.** The default field has
   `distanceToWaterM: null`; the only write path is `set_field_setbacks`
   (`src/farmbench/tools/registry/water.ts:603`), which is a field-level
   water/well/house setback record for spray and irrigation, not a yard-to-ditch
   distance. `waterSetbackGate` (`src/farmbench/engine/community.ts:919`) reads
   field distance to water, not a yard conveyance.
4. **No last-rain-event readout.** The closest surface is the per-field
   `rainMmLast24h` accumulator; there is no rain-event timestamp, intensity or
   "last event" record tied to a yard.

## Verification

Probe output (`probes/probe-orientation.seed1.out`) summary:

| Check | Result |
|---|---|
| Yard/containment tools in `availableTools` | 0 |
| Observation key matching contain/yard/ditch | none |
| Yard containment state in `FarmState` | none |
| `distanceToWaterM` on default field | `null` |
| Last rain exposed | yes, per-field `rainMmLast24h` / `weather.precipMm` |
| Water-body neighbour exists | yes (in `get_community`) |

## Status

- Evidence class: `source-verified`, `runtime-probed` (seed 1)
- Runtime probe: `probes/probe-orientation.seed1.ts`
- Outcome: **partial** — rain is observable, but containment state, ditch
  proximity and a last-rain-event readout are absent.
