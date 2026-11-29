# Agent environmental readiness — produce-holding grade-decay farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is holding perishable vegetable/fruit lots under the right clamp conditions so grade survives to a premium sale. No live model provider was invoked; evidence comes from direct reads of current `src/`, `lat.md/`, `README.md` and a Node 26 type-stripping probe.

Evidence labels: **[source-verified]** = current-tree file/symbol read; **[runtime-probed]** = probe executed on current source; **[committed-artifact]** = checked-in reference/driver config. Items that no longer reproduce are removed from the open set and listed under "Now resolved" in `findings-and-fixes.md`.

Overall verdict: **Mostly agent-ready.** The suspected dead seam is resolved: holding decay is computed from the catalog profile and written to lot grade/value on the Night cadence, and the clamp condition is a real recorded input. Remaining edges: the consolidated storage observation has no produce holding row, the root-clamp multiplier does not apply to produce lots, and no counterfactual lens is registered.

## Stage index

1. [Orientation](stage-1-orientation.md) — holding hours, clamp condition, projected grade.
2. [Profile](stage-2-profile.md) — catalog decay curve selection.
3. [Decay](stage-3-decay.md) — Night persistence of grade/value.
4. [Clamp](stage-4-clamp.md) — cool/humid condition preserving premium grade.
5. [Profit](stage-5-profit.md) — decayed grade price vs clamped counterfactual.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol-level fixes and resolved items.
