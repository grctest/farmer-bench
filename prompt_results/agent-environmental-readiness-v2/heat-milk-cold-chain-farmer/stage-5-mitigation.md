# Stage 5 — Mitigation

**Verdict: Partially ready.** Cooling actions exist and mutate real state, but the agent can only reset temperature or restore a faulted cooler — it cannot invest in higher capacity, so sustained hot weather forces repeated emergency resets.

## What works

- `manage_dairy` is registered in the livestock domain with phase M/A/E and a description that names `cool_tank`, `service_cooler` and `get_dairy_status` (`tools/registry/animal-care.ts:1275-1384`); its generated schema exposes `tankTempC`, `herdId`, `action`.
- `cool_tank` charges `COOL_TANK_COST_CENTS = 900` to utilities and writes `herd.tankTempC = TANK_TEMP_TARGET_C (3 °C)` (`:1300-1329`); `service_cooler` charges `COOLER_SERVICE_COST_CENTS = 4,500` to repairs and restores a nominal, working cooler seam (`:1331-1365`).
- The tick honours the seam: `coolerForHerd` supplies `capacityCPerTick`, and a non-working cooler removes nothing (`livestock-tick.ts:922-933`), so service has a genuine effect after a fault.
- Probe: at 35 °C ambient a capacity of 5 °C/tick holds 3 °C indefinitely, proving capacity is the physical lever the model recognises.

## What is broken / missing for an agent

- No tool can set `capacityCPerTick` above `COOLER_DEFAULT_CAPACITY_C_PER_TICK = 1.5`: the only write is `animal-care.ts:1353` restoring the default. At ambient ≥30 °C a healthy default cooler still saturates to full dump in 4–5 ticks, so the only available mitigation is repeated $9 emergency resets.
- The `tankTempC` schema key is still interpreted as a caller thermometer override in `collect` (`registry-livestock.ts:727-730`), which can bypass a gate without mutating tank state.
- No capacity/power tradeoff (kW, fuel, generator) is priced for the dairy cooler.

## How to fix

- Add a priced `upgrade_cooler` action writing a bounded `capacityCPerTick` (and power draw) and expose it in `get_dairy_status`/alerts; remove the caller `tankTempC` override from mutating paths.

## Citations

`lat.md/tool-catalog#Field and animals`; `src/farmbench/engine/dairy-operations.ts:83-161`; `src/farmbench/tools/registry/animal-care.ts:1275-1380`; `src/farmbench/engine/livestock-tick.ts:920-935`; `src/farmbench/tools/livestock/registry-livestock.ts:727-744`.
