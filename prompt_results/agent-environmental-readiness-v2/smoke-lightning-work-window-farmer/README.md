# Smoke-lightning work-window farmer - environmental readiness audit

Lens: seeded smoke and lightning flags gating spray, harvest and outdoor work
through one consolidated work window. Fixed seed, 365 days, public tools.

Re-audit after remediation (static audit only).

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. **No runtime probe was executed**: no tests,
no check chain, no 365-day season run and no provider. Every claim below is
static source reading or a committed artifact.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-window-computation.md](02-window-computation.md) |
| 3 | [03-smoke-gating.md](03-smoke-gating.md) |
| 4 | [04-lightning-gating.md](04-lightning-gating.md) |
| 5 | [05-night-advance.md](05-night-advance.md) |
| 6 | [06-scheduling-response.md](06-scheduling-response.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The consolidated window is real, shared across spray/harvest/outdoor,
default-enabled, day+1 cached and wired to creation and resume paths. But it
gates only those paths: queued dispatch, active execution and activation of a
proposed order never consult it (**High**, H1). Its drivers remain seeded
random flags rather than smoke or storm models (M1, M3), the public spray reads
ignore field trafficability (M2), lightning carries no priced safety
consequence (M4), and the reference lens that is supposed to evidence this lens
is a synthetic yield patch duplicated from another lens (M5). Crew chores are
outside the gate (M6).

No Critical. One High, six Medium, ten Low. One baseline item is resolved (the
harvest "outdoor-only" claim) and one is partially resolved (restart delay).

## Key sources

`src/farmbench/engine/work-windows.ts#workWindowForDay`,
`#advanceWorkWindowNight`, `#assessWorkWindow`, `#workWindowAlerts`,
`#workWindowGateForOrder`, `#workWindowOperationForOrder`,
`#SMOKE_RESTRICT_INDEX`, `#LIGHTNING_BASE_PROBABILITY`;
`src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`;
`src/farmbench/engine/scheduler/index.ts` (queued dispatch, active loop, resume
loops); `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`;
`src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`;
`src/farmbench/engine/observe-views.ts#projectWeatherView`;
`src/farmbench/engine/labor-system.ts#runNightDomainPasses`;
`lat.md/weather.md#Work windows`.
