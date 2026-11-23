# Stage 4 — Booking dependency

When enforcement is on, the persona expects that no cash posts until a delivery booking exists and a haul has actually moved the grain into elevator storage. That dependency is genuinely implemented — booking, slot guard, freight debit, work-order activation and elevator-lot creation all mutate real state — but it is a four-call sequence that the public surface never fully explains, and the gate's own rejection message only names two of the steps.

## What works

- **Booking is real.** `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:479-550`) validates `deliveryDay`/`bushels`, enforces `ELEVATOR_DAILY_BU_CAP` with `SLOT_FULL` and `nextAvailableDay` (`:508-535`), and appends a `scheduled` delivery item (`:536-550`). [[lat.md/marketing-channels#Elevator and freight]]
- **`haul_load` truly requires a same-day booking.** It calls `bookedDeliveryBu` (`logistics.ts:170-185`) and returns `SLOT_REQUIRED` with the reason `haul requires a same-day delivery booking covering the bushels (schedule_delivery)` when coverage is short (`:345-363`). It then consumes the booking (`:381-402`), creates a `haul_grain` work order (`:403-414`), and debits real freight from cash to marketing (`:421-437`). Probe path matches `tests/unit/engine/physical-delivery-hauling.test.ts:167-211` (`SLOT_REQUIRED` guard, `freightCents=3330`).
- **Haul completion creates a deliverable lot.** Work order completion routes to `applyHaulWorkOrder` through both `crop-completion.ts:1351-1353` and `crop-operations.ts:1007-1009`; `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts:16-79`) splits the lot and creates `L-<order>-ELEV` with `storageStructureId: ELEVATOR_RECEIVING_STRUCTURE_ID` (`:62-77`, `:70`) and posts a handling fee (`:31-42`). [[lat.md/tool-domains#Work-order tools]]
- **`settle_elevator` gates on that lot.** It returns `NOT_AT_ELEVATOR` unless `lot.storageStructureId === 'elevator'` (`logistics.ts:585-595`). The enforced `sell_spot` likewise requires `storageStructureId === 'elevator'` or the ranked destination (`registry/markets.ts:266-269,333-340`).

## What is broken or missing for an AI agent

- **The gate message understates the dependency.** `DELIVERY_REQUIRED` names `haul_load/settle_elevator` or `scheduleHaul=true` (`registry/markets.ts:284-286`) but omits the mandatory `schedule_delivery` booking, `activate_work_order` activation and scheduler completion that `haul_load` actually enforces (`logistics.ts:351-363`, `:454`). An agent that calls `haul_load` directly gets `SLOT_REQUIRED`.
- **Completion is asynchronous and unobservable.** `haul_load` returns `enablingTool: 'activate_work_order'` (`logistics.ts:454`) but no work-order-completion status; the agent must poll before `sell_spot` sees the elevator lot. No observation field surfaces "grain in transit / at elevator."
- **The whole chain is bypassed in the default run.** With `enforceDelivery` false, `sell_spot` never runs the preflight at `:227-314`, so booking/haul are never required (Stage 6).
- **Caller can self-schedule via `scheduleHaul` but that only books, not completes** (`registry/markets.ts:289-313`), so an agent may believe the sale settled when it only got `DELIVERY_SCHEDULED`.

## How to fix

- Expand `DELIVERY_REQUIRED.data` with `enablingTool: 'schedule_delivery'`, `sequence: ['schedule_delivery','haul_load','activate_work_order','sell_spot']`, and the exact `bushels`/`deliveryDay` to use.
- Publish an `inTransitLots`/`elevatorLots` view in `buildObservation` (fed from `scheduled` kind `delivery` and lots with `storageStructureId === 'elevator'`) so the agent can observe completion. [[lat.md/tool-catalog#Observation and memory]]
- Make `deliveryEnforcementEnabled` run-level so the booking/haul chain is actually mandatory on the intended runs (Stage 2).

## Evidence

Source-verified: `logistics.ts:170-185,345-363,381-437,479-550,585-595`; `scheduleHaulBooking` at `:202-272`; `crop-completion.ts:1351-1353`; `crop-operations.ts:1007-1009`; `crop-haul.ts:16-79`; `registry/markets.ts:227-314,333-340`; component tests `tests/unit/engine/physical-delivery-hauling.test.ts:50-105,167-211`. Seed-1 probe D reason text confirms the gate names `haul_load/settle_elevator`; probe E shows a manually delivered lot settles. Runtime caveat: Info F-07 (intermittent EIO).
