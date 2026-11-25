# Stage 5 — Minimum standard

The agent needs `WELFARE_MINIMUM_STANDARD` enforced on delivery, not just displayed. **Works at the processor gate:** the floor is shared with `DELIVERY_WELFARE_FLOOR` and a sub-50 herd is rejected before any receivable is booked. The residual is a dead farm-wide gate helper and no enforcement in auction/cull outlets.

## What works

- `WELFARE_MINIMUM_STANDARD = 50` (`src/farmbench/engine/livestock-welfare.ts:18`) is re-exported as `DELIVERY_WELFARE_FLOOR` (`src/farmbench/engine/livestock-processing.ts:21,124`), so there is one authoritative floor.
- `processorDeliveryAcceptance` pushes `welfare below processor floor` into `reasons` and sets `accepted = reasons.length === 0` (`livestock-processing.ts:539-553`). `send_to_processing` returns `DELIVERY_REJECTED` with the score and reasons before any ledger posting (`src/farmbench/tools/registry/markets.ts:1097-1111`). [[lat.md/compliance-trade#Food safety]]
- The same floor is used by `processorTransportSettlement` (`livestock-processing.ts:608-612`) — though that helper is unwired (F-01) — and `herdWelfare.meetsMinimumStandard` is reported in observation (`observe.ts:232-237`). [[lat.md/livestock-systems#Welfare and husbandry]]

## What is broken or missing for an AI agent

- **F-02:** `farmMeetsWelfareStandard` (`livestock-welfare.ts:240-242`) has no caller; there is no farm-wide enforcement before pricing, even though the docs describe it as the gate for the premium.
- **F-05:** the minimum standard is not applied on auction/cull sales, so an agent can route a sub-50 herd around the processor rejection entirely.
- The hard gate lives on the public `send_to_processing` tool (registered at `markets.ts:894`) but its welfare floor is not advertised in the tool description (`:898-899`), and no alert warns that a herd is about to fail delivery (F-03). [[lat.md/tool-domains#Result codes]]

## How to fix

1. Wire `farmMeetsWelfareStandard` (or an equivalent per-herd check) into every sale handler before pricing, or delete it and document `herdWelfare().meetsMinimumStandard` as the only gate.
2. Apply the same floor on auction/cull outlets and echo `DELIVERY_REJECTED` reasons in all results. [[lat.md/compliance-trade#Food safety]]
3. Add a `welfareDeliveryBlocked` alert with `enablingTool:'husbandry_task'` when a herd is within one task of the floor. [[lat.md/tools#Observations]]

## Evidence

`src/farmbench/engine/livestock-welfare.ts:18,240-242`; `src/farmbench/engine/livestock-processing.ts:21,124,539-553,608-612`; `src/farmbench/tools/registry/markets.ts:894-900,1097-1111`; `src/farmbench/engine/observe.ts:232-237`. Probe unavailable (shared-mount EIO).
