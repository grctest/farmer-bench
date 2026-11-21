# Stage 7 — Sale and profit

Can the data-driven farmer plant, harvest and sell the crop, and does information spending pay for itself over a fixed-seed 365-day year?

Intended behavior: `lat.md/crops.md#Yield and harvest` defines settlement from `yieldPotentialPerAcre × cumulativeQuality`; `lat.md/tool-catalog.md#Markets and logistics` defines the sale path (`sell_spot`/`settle_elevator` for crops); `lat.md/scoring.md#NAV and outcomes` defines terminal scoring. `README.md:3-7` warns the crop economics are partial/uncalibrated and the reference scripted year is not reliably profitable.

## What works now

- The crop loop is reachable through public tools: a seed-1 four-season probe planted `corn_early`, harvested at mature stage, dried/when needed, and sold via `sell_spot` with `scheduleHaul`. All four runs reported `planted:true, harvested:true, sold:true`. (One transient `sell_spot:INVALID_SALE` occurs before a successful retry; the existing dry+haul guidance in `lat.md/tool-catalog.md#Markets and logistics` applies.)
- Information spending changes real state and is scored: sensors now carry NAV residual value (`src/farmbench/engine/scoring.ts:32-48,140`), so hardware is no longer silently written off as pure cash.
- Harvest quantity responds to agronomy in general; the baseline (no information) harvested 891 bu in this run, so the production loop is live.

## What is broken / measured now

- **No information ROI on seed 1 (PA-7, High).** Fresh four-way probe (this session, seed `1`, `standard`, public dispatcher, `scoreFarmRun` terminal):

  | Run | Info spend | Profit (cents) | NAV (cents) | Harvested bu |
  |---|---|---|---|---|
  | full information | 5,323¢ | −6,025,348 | 20,560,652 | 734 |
  | no wildlife control | 3,218¢ | −5,814,848 | 20,771,152 | 734 |
  | no irrigation | 5,323¢ | −6,008,028 | 20,577,972 | 734 |
  | baseline (no info) | 0 | −5,450,338 | 21,135,662 | 891 |

  `deltaProfit = deltaNav = −575,010¢` (−$5,750) for the full-information run versus baseline. Yield fell from 891 to 734 bu; removing wildlife control or irrigation did not recover it. There is no positive, measurable effect of information spending on yield or profit in the reference season.
- **Why:** the live channels that would make information pay are broken or unwired — per-zone VRI is averaged (PA-5), strip-trial settlement is dead (PA-13), lime/variable-rate application is advisory (PA-15), fertigation is not zoned and can partially commit (PA-16), pest thresholds/resistance do not gate spray (PA-9), and nitrate credit is real but its yield effect is not isolated here.
- **Calibration:** all runs are deeply in the red, consistent with `README.md:3-7` and `lat.md/validity-evidence.md#Baselines`; there is no profitability floor. That part needs external economic data / a product decision, not a local code fix.
- `sell_spot` still emits one `INVALID_SALE` before the successful retry in the probe; it is a workflow rough edge, not a blocker.

## Exact fixes

1. Land the wiring fixes in stages 4–6 (PA-5 per-zone settlement, PA-13 trial settlement, PA-15 rate application, PA-16 zoned fertigation, PA-9 threshold-gated spray) so paid information has at least one live yield channel.
2. Calibrate beneficial/wildlife damage so a paid intervention suppresses a loss that actually exists on common seeds; add a regression comparing paid-information versus no-information runs across seeds that fails closed when information never improves profit.
3. Treat profitability floors and fixed-cost/yield calibration as a separate, externally-sourced economics task (per `lat.md/agent-readiness.md#Final remediation pass`); do not invent arbitrary constants inside this audit.
4. Polish: make `sell_spot` guidance explicit in the dry+haul path so the first sale attempt does not fail.
