# 06 — Default-run probe

## Question

In the default run, does `sell_spot` silently settle direct and skip delivery entirely?

## Answer — **Yes**

Fixed-seed probe (`seed: '1'`, `run/probe-default.ts` → `run/probe-default.out.json`), clock at day 200 evening, harvested corn lot `L-DEF-PROBE` (1,000 bu) in `grain_bin_hopper`:

| Observation | Value |
|---|---|
| `state.configId` | `standard` |
| `state.elevator` present | `false` |
| `deliveryEnforcementEnabled(state)` (engine authority) | **`true`** |
| `sell_spot` result | **`OK`** |
| `sell_spot` echo `deliveryEnforcementEnabled` | **`false`** |
| `buyer` / `buyerStanding` / `deliveredLotId` | `null` / `null` / `null` |
| `netRevenueCents` | 45,885 |
| cash delta | +45,885c |
| lot qty after | 900 (100 bu sold) |
| lot storage after | `grain_bin_hopper` (unchanged) |

Then, in the **same** session, escalating with `enforceDelivery: true`:

```json
{ "code": "DELIVERY_REQUIRED",
  "data": { "crop": "corn", "lotId": "L-DEF-PROBE", "quantity": 100,
            "destination": "direct_csa", "enablingTool": "haul_load" },
  "cashDelta": 0 }
```

## Root cause

`src/farmbench/tools/registry/markets-tool-sell-spot.ts:81` — the local `hasDeliveryInfrastructure(state)` omits the `state.configId === 'standard'` branch (and `extendedSystems.delivery.enforcement`). Line 283 then forces `enforceDelivery = false` whenever that local predicate is false and the caller did not pass `enforceDelivery: true`.

Consequences observed:

1. The default run never reaches the `DELIVERY_REQUIRED` / `DELIVERY_DEFERRED` branches — the whole gate is dead by default.
2. The success response reports `deliveryEnforcementEnabled: false`, contradicting `deliveryEnforcementEnabled(state) === true` and hiding the policy from the agent.
3. A delivered-haul workflow is skipped entirely; the lot stays in the storage structure while cash settles.

## Fix

Delete the local duplicate and let the engine authority decide:

```ts
const enforceDelivery = effectiveDeliveryEnforcement(state, input['enforceDelivery']);
```

This is exactly what `src/farmbench/tools/registry/logistics.ts:290` already does for `haul_load` and `settle_elevator`. Then add regression coverage: a fresh `seed: '1'` standard state (no `elevator` seam) must return `DELIVERY_REQUIRED` from `sell_spot`, and a lot already at the elevator must settle with `deliveryEnforcementEnabled: true`.

