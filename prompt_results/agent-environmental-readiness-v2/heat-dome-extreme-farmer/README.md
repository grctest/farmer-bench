# Heat-dome extreme farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready — catalog, arming, trigger and compounding are implemented, but a ≥35 °C 5-day dome never fires in the example year and impact bands do not reach crops.**

Lens: A catalogued multi-day heat dome — trigger bands, return intervals and impact bands reshaping a season. Persona: an AI agent playing a fixed-seed (`"1"`) 365-day season through the public tool surface, with no live model provider. This is a **source-first re-audit against the current tree**: every section-4 symbol was opened and its callers traced. Evidence tags: `[source-verified]` = direct file/symbol read; `[runtime-probed]` = probe executed with Node 26 type-stripping (no `bun` binary); `[committed-artifact]` = checked-in reference/golden file. No source, tests, config, `lat.md/`, prompts, or golden/reference artifacts were modified.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Regime/dome trigger read exposed; return interval/magnitude not.
- [stage-2-catalog-and-probability.md](stage-2-catalog-and-probability.md) — Catalogued with bands/probability, but seed 1 does not roll it.
- [stage-3-trigger.md](stage-3-trigger.md) — Trigger is strict `=== 5` and no weather injection exists.
- [stage-4-impact-bands.md](stage-4-impact-bands.md) — Magnitude bands exist but are not consumed by crops.
- [stage-5-compounding.md](stage-5-compounding.md) — Compound factor stamped but only prices notices/asset loss.
- [stage-6-settlement.md](stage-6-settlement.md) — Dome effects do not reach bushels/revenue in the example year.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; counterfactual is a synthetic yield injection.

## Key design docs

`lat.md/events-markets#Markets and risks#Events`, `lat.md/weather.md#Climate regimes`, `lat.md/validity.md#Calibration and performance`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`, root `README.md`.

## Key symbols

`calibrated-weather.ts#CALIBRATED_EXTREMES`, `#extremeEnabled`, `#extremeAnnualProbability`; `events-breadth.ts#EVENT_MAGNITUDES`; `events.ts#compoundEventFactor`, `#heatDomeArmedForYear`, `#hotDayStreak`, `#HEAT_DOME_REQUIRED_HOT_DAYS`; `weather.ts#applyClimateRegime`, `#applyClimateRegimeState`; `runner/lifecycle-drivers-environmental.ts#cropLens`.

## What works (source-verified / runtime-probed)

- [source-verified] Dome trigger/arming/staged observation and compound stamping are implemented (`events.ts:163-206,302-417`).
- [source-verified] Magnitude band and calibrated severity table exist (`events-breadth.ts:15`, `calibrated-weather.ts:283-321`); extremes enabled by default.
- [runtime-probed] `heatDomeArmedForYear("1",0,[])=false` (p≈0.1667); worst ≥35 °C streak = 2 vs required 5.

## What is broken or missing for an AI agent (source-verified / runtime-probed / committed-artifact)

- [runtime-probed] Max tMax 32.8/33.2/33.6 °C for seeds 1/2/3; 0 days ≥35 °C — the dome can never satisfy its trigger.
- [source-verified] `applyClimateRegime`/`applyClimateRegimeState` inject multipliers and a one-day heat spike, never a multi-day dome band; weather generation and event arming are uncoupled.
- [committed-artifact] All seeds unprofitable; the counterfactual is a 160/40 bu/ac injection.

## Findings

7 current (reproducing) findings: D-01, D-02, D-03, D-04, D-05, D-06, D-07. See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol fixes, and the list of previously reported items that no longer reproduce.
