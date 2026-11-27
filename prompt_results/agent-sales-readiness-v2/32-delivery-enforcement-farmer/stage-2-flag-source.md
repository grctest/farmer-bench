# Stage 2 — Flag source

The agent wants to know where enforcement is set and what its default is in a plain `--seed 1` run. **Partly ready:** the engine predicate now defaults `standard` runs to enforced, but there is still no stored run-level flag, and the sale tool applies a local opt-out that restores direct settlement for a no-haul run.

## What works

- `deliveryEnforcementEnabled` (`src/farmbench/engine/market-system.ts:69-102`) returns `true` for `configId === 'standard'` (`:79`), supports multiple opt-in seam keys (`:81-101`) and an explicit override (`:76`).
- `effectiveDeliveryEnforcement` (`src/farmbench/tools/registry/logistics.ts:126-132`) is escalate-only: a raw `false` cannot disable an enforced run, and it is reported in `haul_load` (`:692-695`) and `settle_elevator` (`:1292-1295`) result data.

## What is broken or missing for an AI agent

- **F-01:** `hasDeliveryOptIn` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:63-94`) deliberately omits the `"standard"` hard-code, and `sell_spot` sets `enforceDelivery = false` when no elevator/flag/work-order is present (`:173-184`). The source comment (`:50-62`) states the engine change "needed" is not yet done. A plain default run therefore still settles direct.
- **F-02:** there is no stored setting to observe: `state.elevator` is optional and only written by `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts:102-104`), and no `configId:'...delivery...'` artifact exists in a default run.
- **F-03:** `sell_spot` passes `enforceDelivery:false` straight to the engine (`:169-184`), where `deliveryEnforcementEnabled` returns false unconditionally (`market-system.ts:76`) — the escalate-only helper is not used on this path.

## How to fix

1. Introduce a stored run-level `deliveryEnforcement` flag seeded from a CLI/config option, have `deliveryEnforcementEnabled` read it instead of hard-coding `standard`, and remove `hasDeliveryOptIn` from the sale tool.
2. Route `sell_spot` through `effectiveDeliveryEnforcement` so a caller `false` cannot disable a run mandate.
3. Publish the resolved flag in observation (stage 1). [[lat.md/events-markets#Markets and prices]]

## Evidence

Source-verified: `market-system.ts:69-102`; `markets-tool-sell-spot.ts:50-62,63-94,169-184`; `logistics.ts:126-132,692-695,1292-1295`; `crop-haul.ts:102-104`. Fixed-seed probe unavailable (F-08). [[lat.md/agent-readiness#Sales and valuation prompts]]
