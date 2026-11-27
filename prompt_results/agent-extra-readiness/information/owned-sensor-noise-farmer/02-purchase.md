# Stage 2 — Purchase

Is `buy_sensor` exposed, routed, and a real cash debit under a fixed `--seed 1`?

## Intent (docs)

`lat.md/tool-plumbing.md#System tool groups` names `infoEconomyToolEntries` as covering information markets; `lat.md/tool-catalog.md#Info, compliance, and systems` lists the info-economy group; `lat.md/information-programs.md#Sensors and subscriptions` says hardware costs money and labor and only improves fidelity, never exposing engine truth.

## Reality (code + probe)

**Exposed and routed.** `buy_sensor` is registered at `src/farmbench/tools/registry/info-economy.ts:246` inside `infoEconomyToolEntries` (domain `observe`, action `buy_sensor`, phase `*`), and that array is spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:44,119`. The public dispatcher reaches it: `invokeToolCore` → `findTool` → handler; the probe called it with `invokeToolCore(session, 'buy_sensor', {sensor_id, field_id}, undefined, false)` and got `ok:true, code:'OK'`.

**Real cash debit and owner hours.** Handler lines `info-economy.ts:307-341`: `costCents = sensor.costCents * quantity`, checks `state.finance.cashCents`, calls `payCash(state, costCents, "Sensor purchase: …", 'equipment')`, then `addOwnerHours(paid, installHours)`. Probe observed exact debits: `soil_moisture_probe` 24,000¢ and `farm_weather_station` 65,000¢; returned `costCents`, `ownerHours`, and the published `noiseMultiplier: 0.62` / `0.50`.

**Validation is real, not a no-op.** Unknown id → `UNKNOWN_ID` with `available` list; field devices without `field_id` → `VALIDATION_ERROR`; unknown field → `UNKNOWN_FIELD`; `MAX_SENSORS = 40` (`info-economy.ts:94`) → `LIMIT_REACHED`; insufficient cash → `INSUFFICIENT_FUNDS`; quantity clamped to 1–10. This is a genuine state-mutating tool, not a notice-only result.

**The purchase lies about its economic effect.** The returned `noiseMultiplier` (0.62) is the *catalog* multiplier from `SENSOR_CATALOG` (`engine/info-sensors.ts:34-95`). It is not the multiplier that later reaches `sensorIrrigationAdvice` (see stage 5). More seriously, the cash debit uses that same hardcoded catalog price, while the NAV bucket uses a residual table copied from the *other* catalog (stage 7). The agent is told "cost $240, noise ×0.62" and sees NAV jump by $450; both numbers are internally inconsistent with the mechanics they describe.

## Verdict

Works: exposure, routing, cash debit, hours, and validation are all real under `--seed 1`. Broken: the reported fidelity number and the scored capital both come from different data than the debited price. See findings F1, F3, F2, F7.
