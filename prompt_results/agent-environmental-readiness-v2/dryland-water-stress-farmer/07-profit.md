# 07 — Profit

## Scope

Does a fixed-seed 365-day year reward moisture-aware rainfed decisions and punish exposure at sensitive stages, or is drought cosmetic?

## What the probes show

- **Drought is cosmetic on the default zoned field.** The zoned corn stand was at wilting point for >100 days across emergence, flowering and grain fill with `waterQuality` pinned at 1.0. Any profit difference between "moisture-aware" and "exposed" zoned plantings is produced by planting-date fit, frost, pests and markets — not by ET deficit.
- **When the whole-field path runs, drought is very consequential.** On an unzoned field with the same seed, drought collapsed `cumulativeQuality` to 0.334 and the harvested yield to 16.28 bu/ac from a 54.30 bu/ac ceiling (a 70% yield loss). The synthetic watered control held `cumQ` ≈ 0.68. So the mechanic can bite when it is reachable — it simply is not reachable in the default mode.
- **The published profit counterfactual is a fertility proxy.** `lifecycle-drivers-environmental.ts` registers `dryland-water-stress-farmer` via `soilLens(..., FERTILE, DEPLETED, ...)`; the artifact `docs/reference/scripted-year-baseline.json` carries `deltaCents: 142479` and the same careful/control hashes as 10 other soil/weather lenses. The "profit" for this lens is the same soil-fertility delta as flood, erosion, nutrient, rainfall and wind.

## Fixed-seed season outcome (seed 1, F-001, public tool surface)

Probe A — zoned (default) corn, planted day 120:
- `order_input` seed-corn partial-filled 90% at day 103; 6 top-up orders days 103–109 before `plant_field` succeeded;
- `unlay_machine` + `configure_machine` required (machines auto laid up at day 1);
- stand died of `frost` on day 247 (grain fill) — no harvest;
- `openingNav` 22,143,014c → `finalNav` 3,729,574c; cash −309,637c (bankrupt/stalled at day 307).

Probe B — zoned (default) corn, planted day 105 (28 days earlier):
- same unlay/configure/seed loop; the crop died of `frost` on day 247 as in Probe A; the run then aborted on an unrelated invariant error (`assertStandingReloadRoundTrip`: `Canonical JSON does not allow values of type undefined`) around the same day, before a final NAV was recorded.

Probe C — unzoned corn_early, planted day 105 (dry):
- matured day 203; harvested 31 bu (16.28 bu/ac), value 13,082c;
- `sell_spot` rejected (ELEVATOR_REJECTED, 32.5% moisture > 22% gate) on every attempt;
- NAV 22,143,014c → 2,855,212c; cash −290,686c (stalled at day 306).

The scripted reference-year artifact (`docs/reference/scripted-year-baseline.json`) independently reports **0 harvested crop lots and negative profit for seeds 1–3**:
seed 1 profit −23,045,970c; seed 2 −27,508,202c; seed 3 −16,597,981c.

## What "moisture-aware" would have to change

For a rainfed farmer to be rewarded for matching stands to stored moisture and avoiding sensitive stages, the engine must:
1. apply the ET-deficit Ky channel to the zoned stand that actually grows (03/04);
2. expose `etDeficitFactor`/`waterStressKyStage` on the zone read so a dry spell at flowering is visible before it is too late (01);
3. make a rainfed run genuinely unable to irrigate (05) so the exposure is real;
4. replace the fertility lens with a water-stress counterfactual (05/07) so the measured profit delta reflects drought;
5. keep the harvest-to-cash path alive (drying step) so a lower yield still converts to revenue.

## Fix

See [findings-and-fixes.md](findings-and-fixes.md) F-01 (zoned Ky bypass), F-03 (fertility proxy), F-04 (zone diagnostics), F-06 (implicit well), and F-13 (moisture gate).

## Evidence classes

`runtime-probed` (seed-1 probes A/B/C), `artifact` (`docs/reference/scripted-year-baseline.json`), `source-verified` (`lifecycle-drivers-environmental.ts`, `scoring.ts`).

