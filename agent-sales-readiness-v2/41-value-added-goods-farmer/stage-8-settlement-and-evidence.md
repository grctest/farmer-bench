# Stage 8 — Settlement and evidence

The final question is whether finished-good value really reaches cash/NAV over a season. The per-sale mechanics are real and the NAV fold is live, but the committed 365-day artifact contains no value-added field, line, batch or sale.

## What works

- `sellSpotLot` posts a balanced `cash`/`crop_sales` ledger entry and the finished-good branches refresh cash from the posted ledger (`src/farmbench/tools/registry/markets.ts:153-177`, `src/farmbench/tools/registry/market-channels.ts:599-637`).
- NAV includes inventory lot `valueCents` (`src/farmbench/engine/scoring.ts:377`) and processing-line capital as NAV-bearing structures (`src/farmbench/engine/value-added-processing.ts:1-6,380-392`), so both the finished lot and the line are scored.
- Night spoilage write-down changes that NAV input (`value-added-processing.ts:605-613`) and `sell_direct` moves counterparty standing (`market-channels.ts:638-661`).
- The four-phase/365-day clock and dual-basis scoring are live (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/engine/scoring.ts#scoreFarmRun`). [[lat.md/simulation#Phase clock]] [[lat.md/scoring#NAV and outcomes]]

## What is broken or missing for an AI agent

- `docs/reference/scripted-year-baseline.json` (`:1-45`) records only `scripted_farm_year`, 365 days, `harvestedCropLots:1`, seed profits −470,673 / +883,993 / +1,511,275c. Its 12 `mechanicScenarios` (`:48-330`) include grain, elevator, specialty, certification, cull, machinery, land, energy, custom-hire and forage cases — none builds a line, processes a lot or sells a finished good.
- `src/farmbench/runner/scripted.ts` has no processing-line or finished-good sale sequence; `scripts/check-reference-year.ts` therefore verifies no value-added value flow.
- Because the register prices are provisional and uncalibrated (stage 2), there is also no published band an agent could target to judge whether a value-added strategy beats the grain baseline. [[lat.md/validity-evidence#Baselines]]

## How to fix

- Add a `value_added_year` mechanic scenario/driver that uses public tools to source a raw kg lot, build a line, process, sell in date, hold a second lot to expiry, and publishes cash, NAV and score deltas for seeds 1–3.
- Verify its target value flow and hash in `scripts/check-reference-year.ts` and add a calibration band once processed-product catalog rows exist (stage 2).

## Evidence

- `docs/reference/scripted-year-baseline.json:1-45,48-330`; `src/farmbench/runner/scripted.ts:1013-1216`; `src/farmbench/engine/scoring.ts:377`; `src/farmbench/engine/value-added-processing.ts:588-628`. [[lat.md/validity-evidence#Baselines]] [[lat.md/crop-operations#Value-added processing]]
- Probe availability: `--seed 1` blocked by EIO; no season result was reproduced here.
