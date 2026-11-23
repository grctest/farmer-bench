# Stage 2 — Flag source

The pivotal question for this lens: where does `deliveryEnforcementEnabled` come from, and what is its value in a plain `--seed 1` run? It is a pure function over state plus an optional per-call override, with **no stored flag**. Its default is `false`, and every opt-in predicate it checks is dead in the shipped production path, so no default or scripted run ever evaluates the delivery-required branch.

## What works

- `deliveryEnforcementEnabled` (`src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled:54-81`) is deterministic and fully enumerable: explicit `override` wins (`:58-59`), then `state.elevator !== undefined` (`:60`), `configId` containing `delivery` (`:61`), and five nested/extended-system flags (`:63-79`). [[lat.md/events-markets#Markets and prices]]
- `sell_spot` passes a real caller override into it (`src/farmbench/tools/registry/markets.ts:218-226`): `enforcementOverride = typeof input['enforceDelivery'] === 'boolean' ? input['enforceDelivery'] : undefined`. The schema exposes `enforceDelivery`, so the seam is reachable by an agent that knows the argument.
- With an explicit override the gate works: probe `D enforced-undelivered → DELIVERY_REQUIRED`, cash change 0; probe `E enforced-delivered → OK`, `buyer=spot_elevator`, `deliveredLotId=L-P3`.

## What is broken or missing for an AI agent

- **Default is off.** `createInitialState` pins `configId: 'standard'` (`src/farmbench/engine/scenario.ts:435`). No `--seed 1` config, ruleset or CLI option sets a delivery config id; probe: `configId=standard`, `enforceDefault=false`.
- **`state.elevator` is never written in production.** The field is typed optional (`src/farmbench/engine/state/types.ts:396`) but the only production references are reads at `market-system.ts:60` and `:329`; the only assignment is in the unit test `tests/unit/engine/physical-delivery-hauling.test.ts:62-68` (`elevator: { tickets: 0 }`). Therefore the queue notice `ELEVATOR_QUEUE` (`market-system.ts:329-344`) is also dead in production.
- **All extended-system predicates are never seeded.** `root.deliveryEnforcement`, `root.logistics.enforceDelivery`, `extendedSystems.delivery.enforcement`, `extendedSystems.logistics.enforceDelivery`, `extendedSystems.marketSalePaths.deliveryEnforcement` (`market-system.ts:63-79`) have no production writer; the grep of `src/` finds only the reader. [[lat.md/state-model]]
- **Caller can disable it.** `override === false` returns `false` immediately (`:59`), so an agent (or the scripted driver) can silently turn off enforcement per call — the opposite of a run-level rule.

## How to fix

- Add a real run configuration field (e.g. `deliveryEnforcement: true` on the run config / `FarmState`) and set it from a `--delivery-enforcement` CLI flag and a named config id; have `createInitialState` (`scenario.ts:433-449`) seed it so `deliveryEnforcementEnabled` reads a stored, observable value.
- Either remove the per-call `enforceDelivery` override or make it escalate-only (`override: true` may enable, `false` may not disable a run-level mandate), so a caller cannot bypass a mandated rule.
- Write or delete the dead predicates: if `state.elevator` should be the opt-in seam, increment `tickets` in `applyHaulWorkOrder` (`crop-haul.ts:16-79`) so `ELEVATOR_QUEUE` and the gate both become live; otherwise delete the unused checks.

## Evidence

Source-verified caller trace: `market-system.ts:54-81` (definition/reads), `:60,329` (only `state.elevator` reads), `:63-79` (unseeded flags), `:329-344` (dead notice); `scenario.ts:433-449` (configId seed at `:435`); `state/types.ts:396`; `registry/markets.ts:218-226` (only caller); `tests/unit/engine/physical-delivery-hauling.test.ts:62-68` (test-only writer). Seed-1 probe A: `configId=standard enforceDefault=false elevator=undefined`; probe D/E confirm the override path. Runtime caveat: Info F-07 (intermittent EIO).
