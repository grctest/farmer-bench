# Agent environmental readiness — multi-year climate regime farmer (renewed 2026-11-30)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is catalog-backed wet/dry/heat/cool regimes and whiplash suppression. No live provider, test suite or `bun test` run was used.

Evidence labels: **[source-verified]**, **[runtime-probed]** (Node 26 type-stripping), **[committed-artifact]**. Open findings are severity-ranked in `findings-and-fixes.md`; the stale "live season shift is skipped" claim is resolved/narrowed.

Overall verdict: **Mechanically live, agentically weak.** `climateRegimeForYear`, `advanceClimateState`, `createClimateSystem` and `applyClimateRegime` are catalog-backed, the live GDD path applies the season shift, heat/cool now enter whiplash suppression, and a catalog shape assertion is callable. Five findings remain: two dead year/sequence APIs, no planning tool, a stale tool description, and fallback/profit-proxy drift. Three former findings are resolved.

## Stage index

1. [Orientation](stage-1-orientation.md) — regime label and catalog outlook.
2. [Regime selection](stage-2-regime-selection.md) — catalog-backed draw.
3. [Persistence](stage-3-persistence.md) — Markov and whiplash suppression.
4. [Weather application](stage-4-weather-application.md) — regime -> daily weather/GDD.
5. [Advanced tools](stage-5-advanced-tools.md) — public surface.
6. [Planning response](stage-6-planning-response.md) — crop/date choice.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
