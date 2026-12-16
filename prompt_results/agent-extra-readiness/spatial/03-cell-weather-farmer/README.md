# Cell-weather farmer — agent-readiness audit

Lens: the live per-cell weather path (`cellDelta` feeding `cellWeatherInputs`) drives grid-tick
water, thermal and hail state. Persona: an AI agent driving field operations under
`realism_v1` and reading grid diagnostics from a bun probe at a fixed seed (no live model
provider).

**Verdict: READY-WITH-GAPS.** The tick computes the seeded delta inline and writes it into
moisture, thermal/GDD and physical quality, and drift exposure is priced into spray deposit.
The per-cell inputs have an unused override that bypasses the delta, the hail probability is
collapsed to 0/1 in the live path, and per-cell outcomes are not agent-readable.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | LOD notice is visible; grid deltas are not. |
| 2 | Seeded cell delta | [02-seeded-cell-delta.md](02-seeded-cell-delta.md) | Pure seeded function of chunk/cell/day. |
| 3 | Live tick wiring | [03-live-tick-wiring.md](03-live-tick-wiring.md) | `updateDirtyChunks` calls it inline. |
| 4 | Thermal and hail | [04-thermal-and-hail.md](04-thermal-and-hail.md) | Temp offset → GDD/thermal; hail → physical. |
| 5 | Hail swath | [05-hail-swath.md](05-hail-swath.md) | Column band from seeded centre and width. |
| 6 | Helper wiring | [06-helper-wiring.md](06-helper-wiring.md) | `cellWeatherInputs` consumed; `standard` override unused. |
| 7 | Crop and spray outcome | [07-crop-and-spray-outcome.md](07-crop-and-spray-outcome.md) | Drift priced into deposit/damage. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Determinism tested; agent readout missing. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
