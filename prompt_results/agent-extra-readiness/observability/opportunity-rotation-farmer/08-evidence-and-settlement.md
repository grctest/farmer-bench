# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that opportunities rotate, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` (lines 7–11) defines four phases/day and 1460 ticks/year; `lat.md/architecture.md#Run lifecycle` (lines 15–19) ties each phase to `endPhase`/`runTick`. `README.md` (lines 3–7) cautions that the shipped script is not reliably profitable and that no-op `run` does not exercise farm mechanics. `lat.md/tools.md#Observations` (line 25) is the only rotation guarantee.

## What works

- A full `--seed 1` season advanced 365 days via the public `advance_one_day` dispatcher tool reached `yearIndex: 1, day: 1, ticks: 1460` — evidence, not fabrication (probe `stage7_8_season.samples`). The smoke command independently reported `phasesAdvanced: 4`.
- Over that year the opportunity feed changed: at day 2 the slice was `[bees,poultry,crop,livestock_processing,herd,health,bootstrap_herd,soil_test]`; at days 91/181/271 `tax` replaced `soil_test` (`day>=90` relevance), and at year rollover it reverted. Visible-lever count rose 38 → 39 with the date-driven `tax` lever.
- A newly active domain persisted across the season: `apiary`/`bees` remained in `activeDomains` and `bees` remained rank 1 at every sample, with colony honey accumulating (0 kg → 5.08 kg by day 181 → 3.25 kg by day 271). The mechanic is state-driven, not cosmetic.
- Real cash settlement was demonstrated mid-season: `manage_bees harvest` minted a saleable lot (value 5500c) and `sell_product honey_extracted` added 499c net cash (probe `settlement-seed1.honey_settlement`). No live provider was used.

## What is broken or missing for an AI agent

- **The season's rotation evidence is thin on domain novelty.** With only a bee apiary activated, the only additional mid-season change is the time-gated `tax` lever. Late-catalog domains built early (pond) never enter the observable slice (stage 4), so a year-long agent that relies on the observation alone cannot discover a new enterprise it just built.
- **The bee lever's "sell honey" promise needs a second tool** (`sell_product`) that the feed never names, so an agent following only `tool`/`label`/`requires` will not realize cash (stage 6).
- No operator-facing evidence artifact records the rotation sequence itself; the observation is ephemeral per round. The full-year sample only exists in the probe output, not in `buildObservation`/persistence. `lat.md/tools.md#Observations` makes no persistence claim, so this is a gap for reproducibility rather than a broken guarantee.

## Fix

1. Persist a bounded `opportunityHistory` seam (day, ids, relevance, active domains) through `endPhase` so a replay/CLI report can prove rotation over a season; expose it via `get_profit_levers {history:true}`.
2. Resolve the tie-break starvation and the `perennial` relevance case (stages 3–4) so a 365-day pivot produces multiple *domain-driven* slice changes, not just one time-driven `tax` change.
3. Add `settleTool`/`settleHint` to the `bees` lever (stage 6) so the observed rotation converts to cash without a hidden second call.

## Evidence citations

`lat.md/simulation.md#Phase clock:7-11`; `lat.md/architecture.md#Run lifecycle:15-19`; `README.md:3-7`; `lat.md/tools.md#Observations:25`; `src/farmbench/engine/facade.ts#endPhase`; `src/farmbench/engine/observe.ts#buildObservation:1120,1215`; probe fields `stage7_8_season.samples`, `stage7_8_season.final_clock`, `settlement-seed1.honey_settlement`, `stage1_exposure.obs_call`.
