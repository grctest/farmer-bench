# Agent environmental readiness — open-air staged-grain exposure farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is harvested grain staged outdoors overnight, where uncovered and vermin multipliers plus wet-bin spoilage should debit bushels before the lot reaches a bin. No live model provider was invoked; evidence comes from direct reads of current `src/`, `lat.md/`, `README.md` and a Node 26 type-stripping probe.

Evidence labels: **[source-verified]** = current-tree file/symbol read; **[runtime-probed]** = probe executed on current source; **[committed-artifact]** = checked-in reference/driver config. Items that no longer reproduce are removed from the open set and listed under "Now resolved" in `findings-and-fixes.md`.

Overall verdict: **Partially agent-ready.** The Night ledger really debits staged lots and wet bins once per night and regrades them, but the two published exposure multipliers are dead constants (the ledger calls the helper with defaults), and there is no persisted staged-lot cover/hours state for the agent to read or manage. No counterfactual lens is registered either.

## Stage index

1. [Orientation](stage-1-orientation.md) — staged-lot cover, moisture and hours readouts.
2. [Exposure](stage-2-exposure.md) — uncovered/vermin multipliers on staged bushels.
3. [Wet bin](stage-3-wet-bin.md) — per-hour spoilage on damp lots.
4. [Night writer](stage-4-night-writer.md) — shrink ledger posting and regrade.
5. [Profit](stage-5-profit.md) — rain-night loss vs covered/promptly binned arm.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol-level fixes and resolved items.
