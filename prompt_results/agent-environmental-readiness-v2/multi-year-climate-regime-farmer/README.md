# Agent environmental readiness — multi-year climate regime farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is catalog-backed wet/dry/heat/cool regimes and whiplash suppression. No live provider was invoked.

Evidence labels: **[source-verified]**, **[runtime-probed]** (Node 26 type-stripping), **[committed-artifact]**. Open findings are severity-ranked in `findings-and-fixes.md`; the stale "live season shift is skipped" claim is resolved/narrowed.

Overall verdict: **Mechanically live, agentically weak.** `climateRegimeForYear`, `advanceClimateState`, `createClimateSystem` and `applyClimateRegime` are real and catalog-backed (seed 1 year 0 = drought, 5-year sequence drought/neutral/wet/neutral/cool), and the live GDD path applies the regime's season shift. But the prompt-cited `weatherYear` and `climateRegimeSequence` APIs are dead/uncalled, whiplash suppression ignores heat/cool, `get_climate`'s description is stale, the fallback table drifts from the catalog, and there is no planning/control tool.

## Stage index

1. [Orientation](stage-1-orientation.md) — regime label and catalog outlook.
2. [Regime selection](stage-2-regime-selection.md) — catalog-backed draw.
3. [Persistence](stage-3-persistence.md) — Markov and whiplash suppression.
4. [Weather application](stage-4-weather-application.md) — regime -> daily weather/GDD.
5. [Advanced tools](stage-5-advanced-tools.md) — public surface.
6. [Planning response](stage-6-planning-response.md) — crop/date choice.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
