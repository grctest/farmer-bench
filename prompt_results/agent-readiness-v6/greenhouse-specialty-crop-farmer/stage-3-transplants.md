# Stage 3 — Transplants — greenhouse farmer

**Verdict: Partially functional. Evidence: source-verified.**

`raise_transplants`, `plant_transplants` and normal `plant_field` must enforce crop compatibility, batch dating/expiry, cell/capacity limits and one-time consumption with a capped establishment bonus.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `raise_transplants`, `plant_transplants` | `tools/registry/crop-animal-expansion.ts:735,770` | source-verified |
| Engine | `engine/transplants.ts#raiseTransplants`, `#useTransplantBatch` | batch ids/cells/expiry validated | source-verified |
| Planting | `tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `engine/crop-completion.ts#applyCropWorkOrderCompletion` | ready batch consumed once at completion with bonus | source-verified |
| Alerts | `engine/transplants.ts#transplantAlerts`, `tools/registry/greenhouse.ts:227` | now published | source-verified (GRH-05 partial) |
| Field status | `get_field_status` | no `expiryDay`/`cellsRemaining`/`compatibleCrops` | source-verified (GRH-05) |

## Trace

- **Exposed / reachable:** both tools registered; batch must be ready and compatible.
- **Executed / effective:** batch consumed once at work-order completion; capped bonus reaches normal planting settlement.
- **Observable / recoverable:** transplant alerts now exist; batch expiry not projected at selection time (GRH-05).
- **Settled / durable:** cell counts and ids unique; rejection rolls back; invariants hold.
- **Repeatable:** second batch cycle works.

## What works
One-time consumption, capped bonus, work-order activation and new alerts are live.

## What is broken or missing
GRH-05 (Low) — expiry/cells/compatibility not in `get_field_status` or rejection data.

## How to fix
Publish `expiryDay`, `cellsRemaining`, `compatibleCrops` in `get_field_status` and include them in expiry rejection data with `enablingTool: 'raise_transplants'`.
