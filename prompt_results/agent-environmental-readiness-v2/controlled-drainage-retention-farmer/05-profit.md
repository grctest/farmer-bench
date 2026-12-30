# Stage 5 — Profit

**Question:** does a fixed-seed wet spell show a real work-window and yield cost
versus an open outlet?

- Evidence class: `source-verified` + `runtime-probed` (seed 2,
  `probes/probe-profit.seed2.ts` → `probes/probe-profit.seed2.out`;
  weather context in `probes/probe-weather-scan.seed1.seed2.out`).
- Status: **no reachable profit path — the wet spell closes zero work-window
  days, the yield channel is not reached, and managing the outlet reduces NAV.**

## What the fixed seeds show

Seed 1 is a dry year (201.7 mm total, largest storm 11 mm, best 7-day rain 22.2
mm); it cannot produce a wet-spell gate. Seed 2 is a wet shared seed (745.6 mm,
largest storm 57.4 mm on day 79, best 7-day rain 110.3 mm starting day 77).

Probe over the seed-2 wet spell (days 76–87, including the 57.4 mm storm on day
79 and the 39.4 mm storm on day 83), same seeded field starting at 140 mm water:

| outlet | closed days | max water mm | max WFPS | fieldTileNavCents | total NAV |
|---|---|---|---|---|---|
| free (open) | 0 | 177.45 | 0.444 | 3,800,000 | 22,137,700 |
| controlled | 0 | 159.55 | 0.399 | 2,470,000 | 20,807,700 |
| blocked | 0 | 177.45 | 0.444 | 950,000 | 19,287,700 |

- **Work-window cost: none.** Every simulated day stayed `trafficable: true`
  for all three outlets. Stored water peaks at 177.45 mm (free/blocked) and
  159.55 mm (controlled), below the 182 mm trafficability threshold on the
  shipped loam. This matches the `lat.md` note that the trafficability wet gate
  is rarely reached and non-trafficable days are freeze-driven.
- **Yield cost: not reached.** The settlement waterlogging input `wfps`
  (`src/farmbench/engine/agronomy.ts:1632`) is `preDrainWaterFilledPoreSpace` of
  the stored (field-capacity-capped) water plus that day's rain. Stored-water
  WFPS peaks at 0.444, below `WATERLOGGING_ONSET_WFPS = 0.55`
  (`src/farmbench/engine/yield.ts:138`). So `drainedWaterloggingFactor` returns
  1 for every recorded tick of the spell; drainage/outlet management changes no
  yield quality and therefore no harvest value.
- **Profit cost of management: NAV negative.** `computeNav` prices installed
  tile through `fieldTileValueCents` (`src/farmbench/engine/scoring.ts:823-848,
  883-891`), dividing `effectiveDrainageCoefficientMmPerDay` by the design
  coefficient. Installing the tile is NAV-neutral (cash converts to a 3.8 M
  structure asset, total 22,137,700), but switching the outlet to `controlled`
  drops `fieldTileNavCents` to 2.47 M (total −1.33 M, −6%) and `block` drops it
  to 0.95 M (total −2.85 M, −12.9%). The agent pays this immediately and gets
  no return in the wet spell.
- **Controlled outlet dries more, not less.** The controlled field's max water is
  159.55 vs 177.45 for open over the same rain, because of the threshold inversion
  documented in stage 3.

## What is broken or missing

1. **No work-window or yield channel is reachable.** Even a 57 mm storm keeps
   stored water under the 182 mm gate and under the 0.55 WFPS waterlogging
   onset. The only live drainage→value link is the fixed tile asset valuation,
   which moves against the agent when it manages the outlet.
2. **The value link is disconnected from retention growth.** `computeNav` uses
   the frozen 7.8 mm/day coefficient (age 0), so `fieldTileValueCents` sees the
   same 35% haircut on day 1 and day 300 regardless of the retention curve.
3. **The "retained share" has no monetary expression.** `updated` soil water
   feeds yield only through the `drainedWaterloggingFactor` relief share (0.05 ×
   relief, ≤ 5% WFPS relief) and through trafficability. Neither is exercised by
   the wet spell or by the retention curve.
4. **No fixed-seed attempt can be made profitable through this seam.** With a
   dry seed there is no wet spell; with a wet seed the gate does not close and
   controlled management costs NAV. The lens's premise (blocked outlet retains a
   growing share that delays reopening and costs yield) is not achievable.

## How to fix

- Fix the threshold inversion and the day-aware coefficient (findings 1–3) so a
  controlled outlet actually holds water and can delay reopening.
- Make trafficability follow the retained water consistently (finding 4):
  `workWindowGateForOrder` should use `field.trafficable` not raw
  `isTrafficable(field.soil)`, so a genuine retention delay closes the work
  window.
- Stop revaluing the tile asset on outlet management: price `fieldTileValueCents`
  from `tileCondition` (and blowout) only, or add the outlet-control state as a
  separate asset adjustment, so a management mode is not an immediate NAV loss
  (finding 5).
- Reconsider the soil-water cap vs WFPS onset: if drainage yield impact is a
  design goal, either let `updateSoilWithFlux` carry saturation above field
  capacity or key the waterlogging factor on `preDrainWaterFilledPoreSpace` at a
  threshold that can be crossed (finding 9).

## References

- `lat.md/land-water.md#Drainage`
- `lat.md/weather.md#Per-field weather and soil settlement`
- `lat.md/crops.md#Soil`
- `lat.md/weather.md#Work windows`
- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/engine/scoring.ts#fieldTileValueCents`
- `src/farmbench/engine/yield.ts#WATERLOGGING_ONSET_WFPS`
- `src/farmbench/engine/agronomy.ts` (wfps / physicalQuality settlement)
- `src/farmbench/engine/soil.ts#updateSoilWithFlux`
