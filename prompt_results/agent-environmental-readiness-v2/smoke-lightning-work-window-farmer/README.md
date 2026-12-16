# Smoke-lightning work-window farmer - environmental readiness audit

Lens: seeded smoke and lightning flags gating spray, harvest and outdoor work
through one consolidated work window. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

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

The consolidated window is real and shared across spray/harvest/outdoor, default
enabled, cached for the upcoming day, and enforced by the scheduler with an
actionable gate. Its drivers are seeded random flags rather than a smoke or
storm model, and the public spray read ignores field trafficability. No High;
three Medium, two Low.

## Key sources

`src/farmbench/engine/work-windows.ts#workWindowForDay`,
`#advanceWorkWindowNight`, `#assessWorkWindow`, `#workWindowAlerts`,
`#workWindowGateForOrder`, `#workWindowOperationForOrder`,
`#SMOKE_RESTRICT_INDEX`, `#LIGHTNING_BASE_PROBABILITY`;
`src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`;
`src/farmbench/engine/scheduler/carry-over.ts` (resume conditions);
`lat.md/weather.md#Work windows`.
