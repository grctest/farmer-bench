# Agent environmental readiness — controlled-drainage-retention farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is holding back tile drainage with a controlled/blocked outlet to trade trafficability and work windows against water-table retention. No live model provider was invoked; evidence comes from direct reads of current `src/`, `lat.md/`, `README.md` and a Node 26 type-stripping probe.

Evidence labels: **[source-verified]** = current-tree file/symbol read; **[runtime-probed]** = probe executed on current source; **[committed-artifact]** = checked-in reference/driver config. Items that no longer reproduce are removed from the open set and listed under "Now resolved" in `findings-and-fixes.md`.

Overall verdict: **Agent-ready on the physical loop.** The suspected dead seam is resolved: the retention factor is consumed by the field weather tick on the next tick, derates the effective drainage coefficient and trafficability gain, and reaches soil water/work windows. Remaining edges: retention ages from the *control* setting day (a plain blocked outlet gets a fixed derate, not a growing retention), and no fixed-seed counterfactual is published for this lens id.

## Stage index

1. [Orientation](stage-1-orientation.md) — outlet mode, blocked flag, coefficient, trafficability.
2. [Retention](stage-2-retention.md) — bounded share that grows with days controlled.
3. [Physics](stage-3-physics.md) — next-tick soil-water and coefficient effects.
4. [Reopening](stage-4-reopening.md) — trafficability/work-window delay.
5. [Profit](stage-5-profit.md) — work-window and yield cost versus an open outlet.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol-level fixes and resolved items.
