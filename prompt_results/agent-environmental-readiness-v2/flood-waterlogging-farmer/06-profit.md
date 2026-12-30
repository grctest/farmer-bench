# 6. Profit

**Question:** does a fixed-seed 365-day year reward drainage and fast flood response?

## Design intent

`README.md` defines a run as a 365-day farm scored on net asset value, with four phases a day and deterministic seeded weather. `lat.md/environmental-systems.md` (`#Weather, physics and reachability`) claims every hazard has a non-zero annual probability so every wired gate is reachable in a single 365-day run. `lat.md/land-water.md` (`#Drainage`) treats tile drainage as a yield- and trafficability-improving investment.

## What the code does

- Tile drainage is capitalized in NAV at install basis × condition × effective/design coefficient (`fieldTileValueCents`, `src/farmbench/engine/scoring.ts:822`), so installation is approximately NAV-neutral at purchase and loses value as condition or capacity falls.
- Yield benefit: tile drainage lowers soil water through `updateSoilWithFlux`, and `drainedWaterloggingFactor` (relief share 0.05) multiplies the physical quality channel in `agronomy.ts:1858`.
- Trafficability benefit: `tileReopensField` reopens saturated ground in `agronomy.ts:1491-1505`, which unblocks paused work orders and planting.
- Flood cost: `applyFloodAssetExposure` damages unprotected machines/structures up to 15% condition per overdue flood night; crops take a 0.7 physical-quality multiplier during an active flood and young stands drown.
- Event scheduling: `createEventSystem` (`src/farmbench/engine/events.ts:760+`) rolls each catalog event four times per day against `1 - (1 - annual_probability)^(1/1460)`. `flood` is 0.08 in `src/farmbench/catalog/data/events/events.json`.

## Runtime probe (seed 1) and reachability

- Seed `1`, year 0, full 365-day RNG replay of the event roll: **0 flood triggers** (also 0 drought, hail, wind and replant_squeeze; 1 storm on day 220).
- The same replay over seeds 1–10 returned 0 flood triggers for every seed; over 200 seeds, 25 seeds (12.5%) had at least one flood (e.g. seed 12 day 28 night).
- Therefore the shipped default seed `1` never exercises the flood/recovery loop; a fixed-seed year cannot reward a response that never occurs.
- Seed 12, day 28 night produced an auto-opened flood incident and an 18-asset `FLOOD_ASSET_DAMAGE` notice, confirming the loss path is live when the event fires.
- `docs/reference/scripted-year-baseline.json` shows the scripted reference driver (seeds 1–3) is unprofitable and harvests 0 crop lots; that baseline does not exercise drainage or flood response, so it cannot demonstrate the reward either.
- A full 365-day dispatcher run is ~40 minutes per `realism/bench/bench.json` (1460 ticks, p95 ~6.2 s/tick), so no uninterrupted full-year dispatch probe was run in this pass.

## What works

- Drainage has real economic channels: lower soil water, reduced ponding (7.2 → 0.108 mm in the pure probe), reopened trafficability, and a small yield-stress improvement. Tile value is also carried in NAV.
- Floods, when they fire, carry real asset damage and crop-quality/drown consequences.
- Costs (tile 95,000c/acre from `DEFAULT_TILE_SYSTEM`, flood actions 2,500–3,500c each, incident unmitigated loss 22,000c/day) are real ledger postings.

## What is broken or missing

- **Flood is not reachable for the default seed.** With an 8% annual rate, seed `1` (and 2–10) never fires; the prompt's default `--seed 1` cannot test recovery. This is a scenario/reachability gap, not a physics bug.
- **The calibrated major-flood band is not in the live settlement.**
  - Live flood events use catalog `duration_ticks: 12` (3 days) (`events.ts:841`), not `majorFloodDurationTicks()` (70 ticks / 17.5 days). The calibrated value is only reached through `armCatalogEvent` (`events.ts:368`).
  - `severityBands.lowlandYieldLoss: [1, 1]` in `CALIBRATED_EXTREMES.major_flood` is never read anywhere in `src/`; a mature crop does not suffer total lowland yield loss from a flood.
  - Consequently the calibrated "major flood" is metadata-only for live play.
- **The economic reward for a fast flood response is thin.** Containing a flood avoids future asset damage and unmitigated loss, but there is no explicit reward or scoring differential for speed; response scores are `ADVISORY_ONLY`. Tile value is NAV-neutral at purchase and the yield relief is only 0.05 WFPS.
- **`applyReplantFieldCompletion` is dead production code** (see stage 5), so the code path an auditor may assume is the replant settlement is not the one that runs.

## Fixes

1. Make a flood reachable in the default seed set for the flood scenario: document a flooding seed (e.g. seed 12) or add a run-config event schedule / `flood` scenario flag so a fixed-seed year can exercise the response loop.
2. Wire the calibrated band into live settlement:
   - In `src/farmbench/engine/events.ts` (event construction around line 841), use `majorFloodDurationTicks(PHASES_PER_DAY)` when `definition.id === 'flood'`.
   - In `agronomy.ts`, apply `extremeSeverityMidpoint('major_flood', 'lowlandYieldLoss')` (capped by lowland share) to flooded fields instead of only the flat 0.7 factor.
3. Add a real fast-response payoff (reduced unmitigated loss, finite containment window) so the profit signal rewards quick playbook response.
4. Recalibrate the `drainedWaterloggingFactor` relief share so the yield benefit is economically meaningful against the 95,000c/acre install cost.

