# Stage 2 — Send tool

`send_to_processing` must be exposed, reachable and mutate herd and delivery state. It is registered and does so: it gates the sale, books slots, removes head and posts a receivable.

## What works

- Registration: `name:'send_to_processing'`, domain `markets`, phase `M/A/E` at `src/farmbench/tools/registry/markets.ts:891-899`; included in `TOOL_REGISTRY` via `registry.ts:147`. The fallback schema lists its handler arguments (`species`, `headCount`, `pickupDay`, `transport`, `transportCondition`) in `src/farmbench/tools/input-schema-fallbacks.json`.
- Validation: integer positive `headCount` (`:903-910`), `pickupDay >= current day` (`:911-928`), a herd of that species with enough head (`:929-946`).
- Unified gate: `livestockSaleGate` enforces standstill/quarantine/withdrawal/certificate preconditions and reports `daysRemaining`, `pathogen`, `certificateId` or `withdrawalTicksRemaining` on rejection (`:947-979`). [[lat.md/compliance-trade#Food safety]]
- State mutation: head removed or herd spliced (`:1127-1133`), a `kind:'processing'` scheduled receivable is appended (`:1134-1145`), a balanced `receivables`/`livestock_sales` ledger entry is posted (`:1146-1162`) and slot usage is recorded (`:1169-1175`).

## What is broken or missing for an AI agent

- There is no documented tool to move a booked pickup once created (stage 5), although the description invites timing the delivery "around a forecast" via `pickupDay` (`:898-899`).
- The `NO_DELIVERY_SLOT` rejection (`:999-1011`) carries plan data but no `enablingTool`, so the agent cannot tell what to call next.
- The scheduled `dueDay` wraps with `dueDay > 365 ? dueDay - 365 : dueDay` (`:1137`), while `processorPickupFromSale` (`src/farmbench/engine/livestock-processing.ts:131-149`) uses modulo arithmetic and is used by another outlet — two builders for one fourteen-day contract (v1 F-10, still present).

## How to fix

- Implement or remove the advertised reschedule path and add a real `enablingTool` to `NO_DELIVERY_SLOT`.
- Route both receivable builders through `processorPickupFromSale` and add a day-360 parity test.

## Evidence

- `src/farmbench/tools/registry/markets.ts:891-1207`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts:131-149`; `src/farmbench/tools/registry.ts:147`. [[lat.md/livestock-systems#Movement, processing, and reportables]]
- Probe availability: `--seed 1` blocked by EIO; no send result was observed here.
