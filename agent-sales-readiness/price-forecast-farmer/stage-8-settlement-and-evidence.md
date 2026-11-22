# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show the forecast-driven difference landing in cash, receivables, NAV or buyer standing, or is the forecast cosmetic?

## Intent (docs)

[[lat.md/validity]] demands evidence, not heuristics, and [[lat.md/scoring#NAV and outcomes]] defines terminal settlement. [[lat.md/runner-scripts]] publishes driver bands, while `README.md:3-7` is candid that the shipped scripted year is not reliably profitable. For this persona, the only question is whether a forecast-driven sale decision produces a measurable settlement delta under a fixed seed.

## Reality (code)

**Forecast activity posts nothing.** `submit_forecast` mutates only `info.forecastSubmissions` and `state.forecasts` (`tools/registry/info-economy.ts:1084-1095`); it calls no ledger function, charges no fee and changes no cash, receivable, inventory, market or standing field. `forecastCalibrationReport` is pure. `record_marketing_plan` stores a record and returns an evaluation (`:922-1003`) with no settlement effect. No result code or notice is produced by making or satisfying a forecast. A full caller trace found no sale, settlement or scoring path that reads a submission id, variable, value, interval or the plan target price (Stages 3, 6).

**The market path and sales are real but forecast-independent.** Evening closes are posted (`markets.ts:253-322`, `market-system.ts:135-141`), and `sell_spot` settles graded lots through `sellSpotLot` with cash/receivables postings (`markets.ts:376-502`, `tools/registry/markets.ts:520-546`). So a sale's *price* is real; the *forecast* simply never enters it.

**Committed reference evidence.** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3), `profitable: false` on all three, `harvestedCropLots: 1`. This is the published scripted driver, not a forecast-led run, and no forecast-led driver exists. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed costs and yield still need external calibration and no profitability floor is enforced. [[lat.md/runner-scripts]] adds that `oracle_partial` has no forecast-access hook, so even the experimental control cannot isolate a forecast advantage.

**No validity gate detects the gap.** [[lat.md/validity]] enumerates V1–V9, calibration bands, exploit bots and counterfactual archive comparison but nothing that compares outcomes with versus without price forecasts. A forecast channel that changes no settlement value can pass every published gate.

## Runtime evidence

No live run was possible (Stage 1): `bun src/farmbench/cli.ts --help` aborts with `CouldntReadCurrentDirectory`, and `src/**` reads are intermittently EIO. Profit figures are therefore quoted from the committed artifact, and the "no settlement effect" conclusion rests on the absence of any ledger/cash/NAV/standing write in the complete forecast caller chain. No live model provider was invoked.

## Works / broken / missing

- **Works:** sale settlement itself is real and auditable (ledger entries, cash/receivables, buyer standing via reputation multiplier).
- **Broken:** the forecast channel is cosmetic with respect to every settlement bucket; no counterfactual forecast-vs-no-forecast delta can be produced.
- **Missing:** a forecast-attributed sale action, a memo/evidence link from submission to ledger entry, a forecast-led baseline artifact, and a validity gate that fails closed when forecasts cannot move the outcome.

## Fixes

See F-05, F-10 and F-11 in [findings-and-fixes.md](findings-and-fixes.md).
