# Agent environmental readiness — humidity / leaf-wetness disease farmer (renewed 2026-11-30)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is humidity- and rain-derived canopy leaf-wetness hours driving disease infection pressure in field and greenhouse. No live model provider, test suite or `bun test` run; all evidence comes from direct reads of current `src/`, `lat.md/` and `README.md`.

Evidence labels: **[source-verified]** = current-tree file/symbol read; **[runtime-probed]** = probe executed on current source; **[committed-artifact]** = checked-in reference/driver config. Findings that no longer reproduce are removed from the open set and listed under "Now resolved" in `findings-and-fixes.md`.

Overall verdict: **Partially agent-ready.** Humidity, wetness hours, infection pressure, forward `pestForecastAlerts` and the yield debit are live and seeded, and `scout_field` publishes an epidemiology card with an economic threshold. Four findings remain: a fixed-proxy profit lens, regime-blind greenhouse weather, single-day wetness with a hidden threshold, and coarse greenhouse control. Former reactive-pressure and threshold findings are resolved.

## Stage index

1. [Orientation](stage-1-orientation.md) — `get_field_status`, `get_climate` and disease reads.
2. [Humidity signal](stage-2-humidity-signal.md) — non-neutral, variable daily RH.
3. [Leaf wetness](stage-3-leaf-wetness.md) — RH + rain -> wetness hours.
4. [Infection pressure](stage-4-infection-pressure.md) — wetness -> pressure -> stand.
5. [Decision](stage-5-decision.md) — scouting / spray work orders that mutate disease state.
6. [Greenhouse parallel](stage-6-greenhouse-parallel.md) — covered-crop humidity factor.
7. [Profit](stage-7-profit.md) — fixed-seed season consequence.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol-level fixes and resolved items.
