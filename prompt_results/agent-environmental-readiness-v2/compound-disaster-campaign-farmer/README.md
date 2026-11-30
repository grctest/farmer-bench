# Agent environmental readiness — compound-disaster campaign farmer (renewed 2026-11-30)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose edge is a scheduled wind -> hail -> flood -> replant-squeeze campaign with compounding overlap. No live provider, test suite or `bun test` run was used.

Evidence labels: **[source-verified]**, **[committed-artifact]**. All stale findings were re-checked against current source; six are now resolved and are listed in `findings-and-fixes.md`.

Overall verdict: **Mostly functional.** The prompted `wind_hail_flood_replant` campaign now ships, playbook replant mutates a failed stand, hail/wind auto-open incidents, incident losses compound, severity interpolates from raw values, and hazard counting de-duplicates. Six former findings are resolved. Remaining: the profit lens prices machine wear rather than a campaign response (F1), and a Low citation-location gap (F2).

## Stage index

1. [Orientation](stage-1-orientation.md) — campaign schedule and stage reads.
2. [Schedule](stage-2-schedule.md) — is the prompted campaign armed?
3. [Stage progression](stage-3-stage-progression.md) — staged hazard firing.
4. [Compounding](stage-4-compounding.md) — overlap amplification.
5. [Playbooks](stage-5-playbooks.md) — incident response actions.
6. [Replant squeeze](stage-6-replant-squeeze.md) — time-bounded replant decision.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md).
