# Agent environmental readiness — humidity / leaf-wetness disease farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is humidity- and rain-derived canopy leaf-wetness hours driving disease infection pressure in field and greenhouse. No live model provider was invoked; all evidence comes from direct reads of current `src/`, `lat.md/`, `README.md`, and Node 26 type-stripping probes.

Evidence labels: **[source-verified]** = current-tree file/symbol read; **[runtime-probed]** = probe executed on current source; **[committed-artifact]** = checked-in reference/driver config. Findings that no longer reproduce are removed from the open set and listed under "Now resolved" in `findings-and-fixes.md`.

Overall verdict: **Partially agent-ready.** The humidity signal, wetness hours, infection pressure and yield debit are live and seeded, and `scout_field` now publishes an epidemiology card (economic threshold, treatment decision). The remaining edge is reactive: pressure is persisted at settlement rather than forecast, wetness is single-day, greenhouse weather is regime-blind, and the season reward is a fixed proxy counterfactual rather than a real treated-vs-neglected comparison.

## Stage index

1. [Orientation](stage-1-orientation.md) — `get_field_status`, `get_climate` and disease reads.
2. [Humidity signal](stage-2-humidity-signal.md) — non-neutral, variable daily RH.
3. [Leaf wetness](stage-3-leaf-wetness.md) — RH + rain -> wetness hours.
4. [Infection pressure](stage-4-infection-pressure.md) — wetness -> pressure -> stand.
5. [Decision](stage-5-decision.md) — scouting / spray work orders that mutate disease state.
6. [Greenhouse parallel](stage-6-greenhouse-parallel.md) — covered-crop humidity factor.
7. [Profit](stage-7-profit.md) — fixed-seed season consequence.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol-level fixes and resolved items.
