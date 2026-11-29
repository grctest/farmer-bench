# Agent environmental readiness — silo-heating warm-wet-grain farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is warm wet grain/oilseed held in bins, with a lower oilseed threshold and a real nightly bushel debit. No live model provider was invoked; evidence comes from direct reads of current `src/`, `lat.md/`, `README.md` and a Node 26 type-stripping probe.

Evidence labels: **[source-verified]** = current-tree file/symbol read; **[runtime-probed]** = probe executed on current source; **[committed-artifact]** = checked-in reference/driver config. Items that no longer reproduce are removed from the open set and listed under "Now resolved" in `findings-and-fixes.md`.

Overall verdict: **Partially agent-ready.** Heating is priced once per affected night from lot state, oilseed really differs in the loss predicate, and the storage readout publishes the heating flag. Two seams remain: the readout uses the *grain* gate even for oilseed (so notice and loss can disagree), the `silo_heating` event is still a proposal, and this lens has no paired counterfactual.

## Stage index

1. [Orientation](stage-1-orientation.md) — storage readout of moisture, temperature, wet-holding hours and heating flag.
2. [Threshold](stage-2-threshold.md) — shared grain and lower oilseed gates.
3. [Night loss](stage-3-night-loss.md) — once-per-night bushel debit and grade aging.
4. [Mitigation](stage-4-mitigation.md) — aeration/drying clearing the wet clock.
5. [Profit](stage-5-profit.md) — priced loss, event gate and counterfactual.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol-level fixes and resolved items.
