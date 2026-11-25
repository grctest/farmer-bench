# Stage 3 — Sell branches

The agent expects `sell_spot` to have two distinct delivery paths: `DELIVERY_REQUIRED` when enforcement is on and the lot is not at the elevator, and a deferred/settled path otherwise. **Ready when reached:** both branches exist, are ordered correctly, and caller prices are rejected before either runs. The problem is reachability (stages 2 and 6).

## What works

- Caller price aliases are rejected first with `INVALID_SALE`, `rejectionCode:'CALLER_PRICING_IGNORED'` and `ignoredArgs` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`); the price is then derived from `counterpartySalePriceCents` (`:151-160`).
- With enforcement on and an undelivered lot, the tool returns `DELIVERY_REQUIRED` naming `haul_load/settle_elevator` (or books a haul when `scheduleHaul === true`) (`:224-272`).
- A deferred settlement path exists via `DELIVERY_DEFERRED` when the queue defers the offered load (`:439-471`), and the settled path uses `sellSpotLot` (`:473-496`). [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **F-03:** both branches are gated by the local `enforceDelivery` flag (`:173-184`), so a caller-supplied `enforceDelivery:false` or a no-haul default run bypasses them entirely.
- `scheduleHaul === true` books a delivery but does not haul or settle (`:247-271`), so the argument can still imply a completed haul that never happened.

## How to fix

1. Enforce through `effectiveDeliveryEnforcement` and keep the gate escalation-only.
2. Either honour `scheduleHaul` through a full book→haul→activate chain or return `SCHEDULE_ONLY` with explicit `remainingSteps` so the result cannot be mistaken for settlement.

## Evidence

Source-verified: `markets-tool-sell-spot.ts:132-144,151-160,173-184,224-272,439-496`; `logistics.ts:126-132`. Fixed-seed probe unavailable (F-08). [[lat.md/marketing-channels#Forward contracts and collections]]
