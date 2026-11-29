# Agent environmental readiness — layer-photoperiod egg-output farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is maintaining light around the 14-hour stimulatory point and avoiding molt so egg output and shell grade earn more. No live model provider was invoked; evidence comes from direct reads of current `src/`, `lat.md/`, `README.md` and a Node 26 type-stripping probe.

Evidence labels: **[source-verified]** = current-tree file/symbol read; **[runtime-probed]** = probe executed on current source; **[committed-artifact]** = checked-in reference/driver config. Items that no longer reproduce are removed from the open set and listed under "Now resolved" in `findings-and-fixes.md`.

Overall verdict: **Mostly agent-ready.** The suspected dead seam is resolved: light hours drive a published lay multiplier that is applied to nightly egg accrual and collection. Remaining edges: the status readout computes the multiplier without the clock (so it disagrees with settlement), setting light has no electricity cost, and no counterfactual lens is registered.

## Stage index

1. [Orientation](stage-1-orientation.md) — light hours, lay multiplier, molt state.
2. [Light programme](stage-2-light-programme.md) — tool, bounds, cost, persisted value.
3. [Lay response](stage-3-lay-response.md) — multiplier from light and molt.
4. [Night write](stage-4-night-write.md) — egg accrual, collection, lot posting.
5. [Profit](stage-5-profit.md) — maintained vs short-day lighting revenue.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol-level fixes and resolved items.
