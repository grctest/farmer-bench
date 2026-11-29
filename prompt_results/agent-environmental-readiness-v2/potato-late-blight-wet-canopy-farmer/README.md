# Agent environmental readiness — potato late-blight wet-canopy farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is mild wet potato-canopy days plus repeated potato rotations driving late-blight pressure into grade, cure and harvest price. No live model provider was invoked; evidence comes from direct reads of current `src/`, `lat.md/`, `README.md` and a Node 26 type-stripping probe.

Evidence labels: **[source-verified]** = current-tree file/symbol read; **[runtime-probed]** = probe executed on current source; **[committed-artifact]** = checked-in reference/driver config. Findings that no longer reproduce are removed from the open set and listed under "Now resolved" in `findings-and-fixes.md`.

Overall verdict: **Mostly agent-ready.** The suspected dead seam is gone: `potatoBlightPressure` is evaluated live in `agronomy.ts`, multiplied into quality, forecast to the agent, and priced again at harvest through cure and timing helpers. Remaining edges: the pressure value itself is weather/rotation-only (a well-timed spray changes the harvest timing factor, not the persisted pressure), wetness is single-day, and this lens has no published paired counterfactual.

## Stage index

1. [Orientation](stage-1-orientation.md) — field blight pressure and cure forecast reads.
2. [Pressure](stage-2-pressure.md) — seeded mild/wet days and rotation memory.
3. [Intervention](stage-3-intervention.md) — protectant spray timing and resistant-vity/risk levers.
4. [Quality](stage-4-quality.md) — blight quality multiplier, timing adjustment, cure grade.
5. [Profit](stage-5-profit.md) — settlement price and fixed-seed counterfactual.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol-level fixes and resolved items.
