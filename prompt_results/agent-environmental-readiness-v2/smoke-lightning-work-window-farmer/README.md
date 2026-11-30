# Agent environmental readiness — smoke / lightning work-window farmer (renewed 2026-11-30)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is a consolidated smoke-and-lightning work window gating spray, harvest and outdoor work. No live provider, test suite or `bun test` run was used.

Evidence labels: **[source-verified]** = current-tree source read; **[runtime-probed]** = Node 26 probe on current source; **[committed-artifact]** = checked-in doc/driver. Open findings are severity-ranked in `findings-and-fixes.md`; fixed items are listed under "Now resolved".

Overall verdict: **Partially agent-ready.** The window is seeded and consolidated, night caching is correct, spray/harvest creation is gated, and the stale harvest-trafficability finding is resolved. Five findings remain (2 High, 2 Medium, 1 Low): outdoor/crew orders bypass the gate, `restartDelayHours` has no consumer, an agronomic cancel can preempt a smoke hold, farm-level trafficability is aggregated, and the read tool drops alert detail.

## Stage index

1. [Orientation](stage-1-orientation.md) — work-window reads and alerts.
2. [Window computation](stage-2-window-computation.md) — seeded verdict.
3. [Smoke gating](stage-3-smoke-gating.md) — smoke index blocking work.
4. [Lightning gating](stage-4-lightning-gating.md) — lightning closing harvest/crew work.
5. [Night advance](stage-5-night-advance.md) — day+1 cache.
6. [Scheduling response](stage-6-scheduling-response.md) — holds, resumes, restart delay.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md) — with resolved items.
