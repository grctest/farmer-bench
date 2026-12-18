# Stage 8 — Evidence and settlement

**Question:** does the fixed-seed A/B show an observable decision and settlement delta, or does paid information remain pure cost?

Docs: `lat.md/scoring.md#NAV and counterfactual evidence` and `#Evidence and counterfactual lanes`, `lat.md/validity-evidence.md`, `lat.md/season-workflows.md#Reports`.

## What works — harness exists

- The counterfactual machinery is present: `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` runs careful-vs-control pairs on a fixed seed (fallback `'3'`, seeds `['2','3','1']`), reads a `metric` of `nav` or `cash`, and sets `pass` only when careful−control is strictly positive; it carries both terminal hashes (`lat.md/scoring.md#NAV and counterfactual evidence`, committed artifact `docs/reference/scripted-year-baseline.json` with 120 lenses).
- `src/farmbench/engine/observe.ts#buildObservation` and `get_value_of_information` make both arms inspectable through the public surface, and the dispatcher records state hash and NAV on every result.

## What is broken / missing for an AI agent

- **No paid-vs-unpaid purchase A/B is committed.** Repo-wide search of the lens registry (`src/farmbench/runner/lifecycle-drivers-environmental.ts`) finds only a **proxy** lens `v6-paid-weather-service-farmer` built with `proxyLens(lotLens(...))` over a synthetic `weather_service` lot (valueCents 18,000 vs 0, ~L1765–L1784); it does not call `subscribe`, `buy_sensor`, `scout_field_visit` or `run_strip_trial` and does not traverse the public tool surface. The other advice-shaped lenses (`cash-bid-weight-advice-farmer`, `advice-rumour-price-signal-farmer`, `price-forecast-farmer`) are market-price path transforms, not purchase A/Bs.
- `get_value_of_information`, `forecastCalibrationReport` and `adviceSignalView` are read-only: they can describe value but cannot produce the paid-vs-unpaid delta themselves.
- Consequently the observable answer under this lens is: **decision deltas are statically traceable, settlement deltas are mechanically reachable, but no committed artifact shows they exceed purchase cost**. Paid information remains, from the benchmark's evidence point of view, unmeasured cost.

## How to fix

1. Add a `LensCounterfactualSpec` to `src/farmbench/runner/lifecycle-drivers-environmental.ts` named e.g. `info-roi-farmer`, with arm transform `extendedSystems.infoNetwork + state.sensors + cash` and settlement steps that call the real purchase tools through `invokeTool` (not a synthetic lot): paid arm calls `buy_sensor`/`subscribe`/`scout_field_visit`/`run_strip_trial` on `--seed 1`; control arm does not. Use `metric: 'nav'` and a second spec with `metric: 'cash'`.
2. Run via `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` on `V6_PERSONA_COUNTERFACTUAL_SEED` (or an explicit `--seed 1`), keep both terminal hashes, and publish through `publishLensCounterfactual` with `pass = careful − control > 0`. Record the decision delta (irrigation `advisedMm`, spray work-order id, advice `signalRef`) alongside the NAV/cash delta so the A/B is observable, not just a number.
3. Add the artifact to `docs/reference/scripted-year-baseline.json` (or a sibling info-ROI artifact) and cite it from `lat.md/scoring.md#NAV and counterfactual evidence`.
4. If the project instead intends information to be an unscored strategy choice, state that explicitly in `lat.md/information-programs.md#Sensors and subscriptions` so this lens is not read as a guarantee.

No runtime probe was run (operator constraint); this conclusion is source- and artifact-verified only.
