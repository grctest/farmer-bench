# Strictly crops-only farmer — FarmBench agent-readiness v6 audit

## Verdict

- **Overall: Partially functional**
- **Technical support: Partially functional** (the work-order → scheduler → completion → storage → elevator loop is source-complete, but queued planting never consumes seed — a Critical economic-integrity hole — and spray inventory can be over-committed)
- **Economic viability: Not verifiable** (no fixed-seed crops-only margin; the mixed reference driver is unprofitable on seeds 1–3 and records zero harvested crop lots)

Runtime behavior was **NOT re-probed**. Claims are **source-verified**, **committed-artifact**, or **historical** (re-verified).

## Persona parameters (recorded, not executed)

| Parameter | Value |
|---|---|
| Seed | `7` (fixed; no run executed) |
| Ruleset | single mode `realism_v1` (zones/grid always on — historical CRO-03 context, see verification) |
| Opening scenario | shipped standard opening farm (`scenario.ts:766`); note opening layer herd H-001 exists and is ignored by this persona (CRO-V6-07) |
| Horizon | 365 days, one crop year (winter wheat needs 730 — disclosed, CRO-V6-06) |
| Enterprise | annual crops only: order inputs → plant/tend via work orders → harvest → dry/store → haul/sell spot or contract; no livestock/bees/orchard purchases |

## Index

| Stage | Document | Gate verdict (source) |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Functional in source (persona-critical sell lever reserved, CRO-04 verified) |
| 2 Acquisition | [02-acquisition.md](02-acquisition.md) | Functional in source (seed gate before planting; delivery next morning) — reservation flaw bites at activation, stage 3 |
| 3 Work orders | [03-work-orders.md](03-work-orders.md) | **Not functional for queued planting economics** — seed never consumed on queued→active path (CRO-V6-01, Critical); scheduler otherwise live |
| 4 Tending | [04-tending.md](04-tending.md) | Partial — labels/REI/weather live; spray overcommit (CRO-V6-03), phantom QUEUED (CRO-V6-04) |
| 5 Harvest and storage | [05-harvest-and-storage.md](05-harvest-and-storage.md) | Functional in source gates (order-derived lot ids, drying caps, storage capacity) |
| 6 Marketing | [06-marketing.md](06-marketing.md) | Functional in source gates (engine quotes only; haul helper not a tool, by design) |
| 7 Profit | [07-profit.md](07-profit.md) | Not verifiable — no crops-only margin (CRO-V6-02) |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Shared plumbing: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `invokeToolCore`/`validateToolArgs` → proposal → `activate_work_order`/scheduler queue → `runScheduler` → completion handlers → Night agronomy/markets/finance → observation → ledger/NAV → invariants.
