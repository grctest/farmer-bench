# 02 — Flag source

## Question

Where is `deliveryEnforcementEnabled` set, and what is its default in a plain `--seed 1` run?

## Engine authority

`src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled`: an escalate-only predicate derived from state:

| Condition | Result |
|---|---|
| `override === true` | `true` |
| `state.configId === 'standard'` | `true` |
| `state.elevator !== undefined` | `true` |
| `state.configId.toLowerCase().includes('delivery')` | `true` |
| `state.deliveryEnforcement === true` | `true` |
| `state.logistics.enforceDelivery === true` | `true` |
| `state.extendedSystems.delivery.enforcement === true` | `true` |
| `state.extendedSystems.logistics.enforceDelivery === true` | `true` |
| `state.extendedSystems.marketSalePaths.deliveryEnforcement === true` | `true` |
| otherwise | `false` |

Nobody sets a `deliveryEnforcement` flag in an ordinary run. The default state comes from `src/farmbench/engine/scenario.ts#buildStartingState`, which stamps `configId: 'standard'` and creates **no** `elevator` seam. Therefore:

- `deliveryEnforcementEnabled(state)` is **`true`** in a plain `--seed 1` run ([probe-default.out.json](run/probe-default.out.json): `run.deliveryEnforcementEnabled: true`).
- The `state.elevator` seam is only created later, when an elevator settlement ticket is persisted (`src/farmbench/engine/elevator.ts:1210`) or crop-haul (`src/farmbench/engine/crop-haul.ts:691`).

## The divergence that matters

`src/farmbench/tools/registry/markets-tool-sell-spot.ts:81` has a **local duplicate** predicate `hasDeliveryInfrastructure(state)` that mirrors most of the engine rule but **omits `state.configId === 'standard'` and `extendedSystems.delivery.enforcement`**. `sell_spot` then computes (line 283):

```
noHaulInfrastructure = !hasDeliveryInfrastructure(state) && input.enforceDelivery !== true
enforceDelivery = noHaulInfrastructure ? false : effectiveDeliveryEnforcement(state, input.enforceDelivery)
```

In the default run `hasDeliveryInfrastructure` returns `false`, so `enforceDelivery` is forced to `false` even though the engine authority says the run enforces delivery.

## Live caller chain

- `deliveryEnforcementEnabled` is called by `src/farmbench/tools/registry/logistics.ts#effectiveDeliveryEnforcement` (line 290).
- `effectiveDeliveryEnforcement` is called by `sell_spot` (line 288), `haul_load` (line 1339, echo), `settle_elevator` (line 2208, echo).
- `deliveryEnforcementEnabled` is also called by the UI observation (`src/_elysia/app/src/sessions/observation.ts:1645`).
- The agent tool surface has **no** read path to it besides a `sell_spot` response field.

## Runtime probe (`runtime-probed`)

| Field | Value |
|---|---|
| run configId | `standard` |
| `state.elevator` present | `false` |
| `deliveryEnforcementEnabled(state)` | `true` |
| `sell_spot` echo `deliveryEnforcementEnabled` | `false` |
| `sell_spot` result | `OK`, cash +45,885c |

## Fix

One predicate, one authority. Replace the local `hasDeliveryInfrastructure` with `effectiveDeliveryEnforcement(state, input.enforceDelivery)` exactly as `logistics.ts` does, or add the missing `standard` and `extendedSystems.delivery.enforcement` branches to `hasDeliveryInfrastructure`. The first option removes the drift class entirely.

