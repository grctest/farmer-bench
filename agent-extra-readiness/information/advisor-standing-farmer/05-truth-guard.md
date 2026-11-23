# Stage 5 — Truth guard

## Question

Is the engine's hidden `truth` field absent from every published advice payload?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` (lines 7–11) states that `adviceObservation`'s "published form omits the engine's hidden `truth` field so paid advice cannot reveal ground truth for free." The prompt requires confirming that no standing path leaks it.

## What works

- `AdviceObservation` deliberately carries a private `truth` field (`src/farmbench/engine/info-network.ts#AdviceObservation:266-281`, field at line 272) and `adviceObservation` returns it internally (line 311).
- `get_advice` strips it before publishing: `src/farmbench/tools/registry/info-advice.ts:185-186` destructures `const { truth: _hiddenTruth, ...publishedObservation } = observation; void _hiddenTruth;` and publishes only `publishedObservation` (line 250). The `--seed 1` paid-advice observation keys were `sourceId, kind, value, error, accuracy, bias, conflictOfInterest` — `obsHasTruth:false` at all three standing bands.
- `get_info_network` does not leak truth either: `informationNetworkSnapshot` (`info-economy.ts:127-165`) publishes `rumours`, `knowledgeFlags`, `adviceVisits`, sensors, subscriptions, scouting, trials, marketing plan and `catalogue().adviceSources`; none carries a `truth` value. `RumourItem` is explicitly `stateChange:false` (`info-network.ts:193`) and its confidence is a published reliability band, not hidden state.
- `get_standing` publishes cash/debt/line (public financial inputs) and reputation records, not advice truth (`observe.ts:1134-1141`).

## What is broken or missing for an AI agent

- **No defect found on the truth-guard path.** The guard is implemented at the single live publication seam (`info-advice.ts:185`) and holds at `--seed 1` across all probed standing bands.
- **Residual risk is structural, not observed:** `AdvisorReport`/`StandingReport` are exported publicly (`src/farmbench/public/engine.ts:3-11`) alongside `adviceObservation`, so a future caller that publishes the raw `AdviceObservation` directly (bypassing `get_advice`) would leak `truth`. There is no type-level `Omit<AdviceObservation, 'truth'>` in the public surface to prevent that. This is a hardening note, not a current leak — no live caller does it (grep found only `info-advice.ts:184`).

## Fix

1. Optional hardening: publish a `PublicAdviceObservation = Omit<AdviceObservation, 'truth'>` type from `src/farmbench/public/engine.ts` and have `get_advice` return that type, so `truth` cannot be forwarded by accident.
2. Add a regression assertion that the paid `get_advice` data has no `truth` key (the probe already checks `obsHasTruth === false`); keep it as the guard for future standing-weighting changes.

## Evidence citations

`src/farmbench/engine/info-network.ts#AdviceObservation:266-281`, `#adviceObservation:290-317`; `src/farmbench/tools/registry/info-advice.ts#get_advice:184-186`, `:236-251`; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:127-165`; `src/farmbench/tools/registry/observe.ts#get_standing:1134-1141`; `--seed 1` probe fields `obsHasTruth:false`, `paid_advice_observation`, `infoNetworkKeys`.
