# Stage 2 — Flag source

Question: where is `deliveryEnforcementEnabled` set, and what is its default in a plain `--seed 1`
run?

## What works

- **source-verified** `deliveryEnforcementEnabled(state, override?)`
  (`src/farmbench/engine/market-system.ts:269-298`) is state-derived and escalate-only:
  `override === true` wins; a caller `false` is never honoured.
- **source-verified** It returns true when:
  - `state.configId === 'standard'` (`:277`),
  - `state.elevator !== undefined`,
  - the config id contains `delivery`,
  - or a persisted `deliveryEnforcement`, `logistics.enforceDelivery`, `extendedSystems.delivery.enforcement`, `extendedSystems.logistics.enforceDelivery` or `extendedSystems.marketSalePaths.deliveryEnforcement` flag is true.
- **source-verified** `createScenario` sets `configId: 'standard'`
  (`src/farmbench/engine/scenario.ts:769`) with no `elevator` field, so a plain run resolves to
  **true** by the first branch.

## What is missing for an agent

- **source-verified** `effectiveDeliveryEnforcement` (`logistics.ts:275-283`) forwards this, so the
  booking and elevator tools see true in a plain run.
- **source-verified** The setting is not persisted; it is recomputed from config and state, so an
  agent cannot read "was delivery enforced yesterday" from state.
