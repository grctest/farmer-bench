# Stage 2 — Purchase

**Question:** is `buy_sensor` from `infoEconomyToolEntries` exposed, routed, and a real cash debit under a fixed seed?

## What works (source-verified)

- **Exposed and routed.** `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` declares `buy_sensor` at `order: 79`, `domain: 'observe'`, `action: 'buy_sensor'`, `phase: '*'` (lines 272–280). It enters `TOOL_REGISTRY` through `src/farmbench/tools/registry.ts` line 145, is named in `INFORMATION_DOMAIN_TOOL_NAMES` (line 223), and is dispatched generically by tool name through `src/farmbench/runner/dispatcher.ts#invokeToolCore` (no special-case exclusion; `tools.md#Dispatcher sessions` documents the generic guard order). No `available`/`prerequisite` predicate hides it in `availableToolsForState` (lines 1054–1088).
- **Catalog-owned economics.** Price comes from `sensorDefinition(sensorId)` → `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`, never from caller arguments. An unknown id returns `UNKNOWN_ID` with the available list (lines 284–296). `quantity` is bounded 1–10 and the duplicate guard allows exactly one active unit per sensor and scope (lines 297–358), so a multi-unit order is refused as `DUPLICATE_SENSOR` rather than minting stacked devices.
- **Real debit.** `payCash(state, costCents, 'Sensor purchase: ...', 'equipment')` at lines 393–398 posts a balanced ledger pair (debit `equipment`, credit `cash`) through `src/farmbench/tools/registry/info-common.ts#payCash` (lines 55–82), which resets `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`. This is a state mutation, not a notice. Owner installation hours are charged through `addOwnerHours` (lines 379–402) with a `NO_OPERATOR` guard at 16 h/day.
- **Preconditions fail safely.** Insufficient cash yields `INSUFFICIENT_FUNDS` naming `borrow_operating_line` (lines 367–377); a field device without `field_id` yields `VALIDATION_ERROR` (lines 305–315); an unknown field yields `UNKNOWN_FIELD` (lines 316–327); the 40-device cap yields `LIMIT_REACHED` (lines 359–366).

## What is broken or missing

- No purchase-side defect was found in the current source. The cash debit, catalog authority, duplicate guard and enabling hint are all live.
- **L1 (Low, settlement-side):** the `equipment` debit is never disposed when the sensor reaches catalog expiry (see `07-nav-scoring.md`). This does not make the purchase a no-op; it leaves a stale asset account after the NAV bucket zeroes.

## How to fix

No purchase-stage fix is required. Optional hardening: echo the catalog `noiseMultiplier` and `lifetimeDays` in the `buy_sensor` result data (currently only `noiseMultiplier` is echoed, lines 412–421) so an agent can compare devices without a second `get_sensors` call.

## Evidence chain

`infoEconomyToolEntries#buy_sensor` → `TOOL_REGISTRY` (`registry.ts:145`) → `providerVisibleTools`/`availableToolsForState` → `dispatcher.ts#invokeToolCore` → handler → `payCash` + `withInfo` + `createInstalledSensor`/`toSensorState`. Static only; the operator forbade a fixed-seed dispatcher probe, so no runtime A/B was re-executed.
