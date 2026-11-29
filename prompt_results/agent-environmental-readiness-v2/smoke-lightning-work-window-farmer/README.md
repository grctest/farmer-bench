# Agent environmental readiness — smoke / lightning work-window farmer (v2 re-audit)

Persona: an agent running a fixed-seed (`--seed 1`) 365-day season whose only edge is a consolidated smoke-and-lightning work window gating spray, harvest and outdoor work. No live provider was invoked.

Evidence labels: **[source-verified]** = current-tree source read; **[runtime-probed]** = Node 26 probe on current source; **[committed-artifact]** = checked-in doc/driver. Open findings are severity-ranked in `findings-and-fixes.md`; fixed items are listed under "Now resolved".

Overall verdict: **Partially agent-ready.** The window is seeded and consolidated (smoke>=55 closes, lightning adds a 2 h restart), night caching is correct, and spray/harvest creation is gated. But outdoor/crew order creation bypasses the gate, `restartDelayHours` has no timer consumer, a smoke hold can be cancelled by the agronomic-window check first, the top-level observation collapses per-field trafficability, the dedicated tool drops alert detail, and the human-play briefing is seedless. The stale harvest-trafficability finding is now **resolved**.

## Stage index

1. [Orientation](stage-1-orientation.md) — work-window reads and alerts.
2. [Window computation](stage-2-window-computation.md) — seeded verdict.
3. [Smoke gating](stage-3-smoke-gating.md) — smoke index blocking work.
4. [Lightning gating](stage-4-lightning-gating.md) — lightning closing harvest/crew work.
5. [Night advance](stage-5-night-advance.md) — day+1 cache.
6. [Scheduling response](stage-6-scheduling-response.md) — holds, resumes, restart delay.
7. [Profit](stage-7-profit.md) — season consequence.

[Findings and fixes](findings-and-fixes.md) — with resolved items.
