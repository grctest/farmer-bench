# Agent environmental readiness — hive-water-stress forage-dearth farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is keeping a colony watered through a hot dry forage dearth so honey gain and colony health survive. No live model provider was invoked; evidence comes from direct reads of current `src/`, `lat.md/`, `README.md` and a Node 26 type-stripping probe.

Evidence labels: **[source-verified]** = current-tree file/symbol read; **[runtime-probed]** = probe executed on current source; **[committed-artifact]** = checked-in reference/driver config. Items that no longer reproduce are removed from the open set and listed under "Now resolved" in `findings-and-fixes.md`.

Overall verdict: **Mostly agent-ready.** The suspected dead seam is resolved: colony water is consumed each Night tick and cuts both health and nectar. Remaining edges: the refill is free and has no unique-id idempotency, `waterStressed` is declared on the observation but never populated, and the dearth floor is bloom-calendar-driven rather than drought-severity-driven.

## Stage index

1. [Orientation](stage-1-orientation.md) — water reserve, dearth floor and enabling water action.
2. [Draw](stage-2-draw.md) — litres debited per tick from persisted colony state.
3. [Stress](stage-3-stress.md) — health/nectar loss under forage dearth.
4. [Refill](stage-4-refill.md) — water action cost and repeated-call semantics.
5. [Profit](stage-5-profit.md) — honey/health loss vs watered arm.

[Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol-level fixes and resolved items.
