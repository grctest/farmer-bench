# Frost-chain farmer — agentic readiness audit

Audit of the **full frost chain** through FarmBench's public tool surface over a
365-day season: tender-crop planting gates, stand kill, harvest-grade gates,
forecast arming, protection capacity and structural buffer.

Persona: an AI agent playing one seeded season, respecting frost-tender
planting gates, arming protection from forecasts before cold nights, working
within protection capacity, and relying on structural buffers only where they
exist. Edge = chaining the whole frost response, not one gate.

## Design references

- `lat.md/crops.md` — Planting timing and weather losses; Yield and harvest.
- `lat.md/weather.md` — Field weather (frost, forecasts).
- `lat.md/land-water.md` — Irrigation hazards and frost.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — water/frost and observation tools.

## Stage documents

| # | Stage | Document |
|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Planting gate | [02-planting-gate.md](02-planting-gate.md) |
| 3 | Stand kill | [03-stand-kill.md](03-stand-kill.md) |
| 4 | Harvest-grade gate | [04-harvest-grade-gate.md](04-harvest-grade-gate.md) |
| 5 | Forecast arming | [05-forecast-arming.md](05-forecast-arming.md) |
| 6 | Capacity and buffer | [06-capacity-and-buffer.md](06-capacity-and-buffer.md) |
| 7 | Profit | [07-profit.md](07-profit.md) |

## Findings

[findings-and-fixes.md](findings-and-fixes.md) · Verification:
[verification.md](verification.md).

## Headline verdict

**Partially ready.** -> **Partially ready (unchanged).** The chain is mostly wired: gates fire, frost can kill stands, protection arms and resolves, and structures buffer. But the gates and protection resolve against **regional** weather while stand kill uses field-local frost, protection has an **opaque double benefit** with a survival factor that is never 1, and the parity-pinned harvest delegate is **bypassed** by the actual tool call sites. The persona can chain the steps, but not trust that they act on the same night it sees.

Enhancement pass: 7 confirmed, 0 corrected, 1 invalidated (FR-06 now reaches lot price), 0 new against the pre-enhancement report. Enhanced severity tally: 0 Critical, 3 High, 3 Medium, 1 Low.
