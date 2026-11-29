# Agent environmental readiness — compound-disaster campaign farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is a scheduled wind -> hail -> flood -> replant-squeeze campaign with compounding overlap. No live provider was invoked.

Evidence labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. All stale findings were re-checked; none reproduce differently, so all remain open and are detailed in `findings-and-fixes.md`.

Overall verdict: **Partially functional, not the prompted campaign.** Four real campaigns ship (including hail/wind/replant and wind/derecho chains), staged events and a compound factor are real, and playbook tools are reachable. But the exact wind -> hail -> flood -> replant sequence is absent from a plain seed-1 run, playbook `order_seed`/`replant_field` actions are paid no-ops, hail/wind/replant steps do not auto-open incidents, incident losses ignore the compound factor, stage severity collapses to a band midpoint, and the hazard count double-counts.

## Stage index

1. [Orientation](stage-1-orientation.md) — campaign schedule and stage reads.
2. [Schedule](stage-2-schedule.md) — is the prompted campaign armed?
3. [Stage progression](stage-3-stage-progression.md) — staged hazard firing.
4. [Compounding](stage-4-compounding.md) — overlap amplification.
5. [Playbooks](stage-5-playbooks.md) — incident response actions.
6. [Replant squeeze](stage-6-replant-squeeze.md) — time-bounded replant decision.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
