# Stage 2 - Flag source

Question: where is `deliveryEnforcementEnabled` set, and what is its default in a plain `--seed 1` run?

**Verdict: DEFAULT IS TRUE AT THE ENGINE AUTHORITY, BUT FALSE AT THE SALE.** The flag is not set anywhere; it is derived. `deliveryEnforcementEnabled` resolves true for the standard run, while `sell_spot`'s private copy resolves false.

## What works

- **source-verified** `deliveryEnforcementEnabled(state, override?)` is state-derived and escalate-only (`src/farmbench/engine/market-system.ts:269-300`): `override === true` wins (`:277`), a caller `false` is never honoured. It returns true when `state.configId === 'standard'` (`:278`), `state.elevator !== undefined` (`:279`), the config id contains `delivery` (`:280`), or a persisted `deliveryEnforcement` / `logistics.enforceDelivery` / `extendedSystems.delivery.enforcement` / `extendedSystems.logistics.enforceDelivery` / `extendedSystems.marketSalePaths.deliveryEnforcement` flag is true (`:281-298`).
- **source-verified** `buildStartingState` sets `configId: 'standard'` (`src/farmbench/engine/scenario.ts:769`) and creates no `elevator` seam (`:767-816`), so a plain `--seed 1` run resolves **true** through the first branch.
- **source-verified** `effectiveDeliveryEnforcement` forwards the same function (`src/farmbench/tools/registry/logistics.ts:274-280`), and it is the only live caller: `sell_spot` uses it for its gate, while `haul_load` and `settle_elevator` call it only to echo the value in their result data (`logistics.ts:1266-1269`, `:2076-2079`). Nothing inside `market-system.ts` calls it.
- **runtime-probed** `createRun({seed:'1'})` gives `configId: 'standard'`, no `elevator` seam, and `deliveryEnforcementEnabled(state) === true`.

## What is broken or missing

- **source-verified** `sell_spot` does not use the authority as its gate. It has a private `hasDeliveryInfrastructure` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:84-100`) that re-implements a subset of the same checks and **omits `configId === 'standard'`** (and `extendedSystems.delivery.enforcement`). With `noHaulInfrastructure = !hasDeliveryInfrastructure(state) && input['enforceDelivery'] !== true`, `enforceDelivery` is forced to false (`:288-293`).
- **source-verified** Four of the persisted branches are phantom seams: `deliveryEnforcement`, root `logistics.enforceDelivery`, `extendedSystems.delivery.enforcement` and `extendedSystems.marketSalePaths.deliveryEnforcement` are read (`market-system.ts:281-298`) but are not declared on `FarmState`/`ExtendedFarmSystems` (`src/farmbench/engine/state/types.ts:297-311` has no `deliveryEnforcement`) and no production code writes them (repo-wide grep: only reads).
- **source-verified** There is no run-config or CLI option to enable delivery enforcement; `resolveRunConfig` has no delivery field (`src/farmbench/engine/run-config.ts`), and every production run is `configId: 'standard'`. The only other config ids used anywhere are test fixtures (`legacy-direct`, `delivery-enabled`).
- **source-verified** The effective value is history-dependent: `state.elevator` is only written by haul completion (`src/farmbench/engine/crop-haul.ts:684-686`) and elevator settlement persistence (`src/farmbench/engine/elevator.ts:1237-1255`). A fresh run is therefore "direct" until the farm has already hauled or settled once, after which `sell_spot` flips to enforced.

## Docs anchors

`lat.md/events-markets.md:23` (a missed physical delivery window costs 8c/bu and docks buyer standing once), `lat.md/marketing-channels.md:77` (elevator and freight path), `lat.md/state-model.md:13` (optional seams are extensions, absent keys are canonically omitted).

## Probe

Fixed seed 1, default opening state:

```
deliveryEnforcementEnabled(state)          -> true
sell_spot {crop:'corn', lotId, quantity:10} -> OK, data.deliveryEnforcementEnabled: false
settle_elevator {lotId, quantityBu:10}      -> OK, data.deliveryEnforcementEnabled: true   (same state, no elevator seam)
```

Staging `elevator: {tickets: 0}` on the same state makes `sell_spot` return `DELIVERY_REQUIRED`.

## Fix

Delete `hasDeliveryInfrastructure` and gate `sell_spot` on `effectiveDeliveryEnforcement` alone (it already treats a bare standard run as enforced), or make `hasDeliveryInfrastructure` delegate to `deliveryEnforcementEnabled`. If delivery is meant to be opt-in, remove the `configId === 'standard'` branch instead and add a real run-config option plus a typed, written state seam - but keep one authority either way.
