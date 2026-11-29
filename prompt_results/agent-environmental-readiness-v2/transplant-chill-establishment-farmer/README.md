# Agent environmental readiness — transplant-chill establishment farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is nursery plugs moved outdoors into a chilly night, banking a reduced establishment bonus at hand-off. No live model provider was invoked; evidence comes from direct reads of current `src/`, `lat.md/`, `README.md` and a Node 26 type-stripping probe.

Evidence labels: **[source-verified]** = current-tree file/symbol read; **[runtime-probed]** = probe executed on current source; **[committed-artifact]** = checked-in reference/driver config. Items that no longer reproduce are removed from the open set and listed under "Now resolved" in `findings-and-fixes.md`.

Overall verdict: **Mostly agent-ready.** The suspected dead seam is resolved: the chill factor is consumed at planting settlement and reaches yield/NAV. Remaining edges: the factor reads raw `dailyWeather` (regime-blind) while the rest of the season uses `weatherForRunDay`; the batch observation publishes only counts, not readiness dates/night temperature; and no fixed-seed counterfactual is registered for this lens.

## Stage index

1. [Orientation](stage-1-orientation.md) — batch readiness, night temperature, planting window.
2. [Weather factor](stage-2-weather-factor.md) — seeded night cold → establishment factor.
3. [Hand-off](stage-3-hand-off.md) — one-batch consumption and persisted bonus.
4. [Stage consequence](stage-4-stage-consequence.md) — bonus → stand quality → grade/yield.
5. [Profit](stage-5-profit.md) — cold-night cash loss vs warm counterfactual.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol-level fixes and resolved items.
