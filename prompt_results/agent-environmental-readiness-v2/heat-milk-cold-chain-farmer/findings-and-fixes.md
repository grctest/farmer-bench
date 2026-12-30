# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/environmental-prompts/26-heat-milk-cold-chain-farmer.md`.

Evidence classes: `source-verified` (read in `src/`/`lat.md/`) and `runtime-probed` (seed `1` ephemeral Bun probe).

Severity scale: **High** = blocks or corrupts the cold-chain loop; **Medium** = misleads the agent or under/over-prices a cold-chain decision; **Low** = wording or readout polish.

## Summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| F1 | High | `resolve_night_emergency kind=cooler_failure` fabricates and multiplies the dump loss, and is ungated on an active event | Implemented and verified |
| F2 | High | No action ends an active `cooler_failure` event, so mitigation bought during the event is wasted | Implemented and verified |
| F3 | High | Observation and `get_herd_status` report `coolerCapacityCPerTick: 0` / `coolerWorking: true` from the raw seam | Implemented and verified |
| F4 | Medium | `collect` dumps the whole 4–9 °C bucket with no ledger loss while the sale path settles a graded partial dump | Implemented and verified |
| F5 | Medium | Pushed-notice enabling tools point `WARM_TANK` and `COOLER_FAILURE` at the wrong tools | Implemented and verified |
| F6 | Medium | Heat-dome uplift does not reach the dairy tank ambient (`weatherForRunDay` called without `events`/`tick`) | Implemented and verified |
| F7 | Medium | `heat-milk-cold-chain-farmer` lifecycle lens is a synthetic lot-value patch, not a cold-chain counterfactual | Implemented and verified |
| F8 | Low | `tankDumpNotice` emits `COOLER_FAILURE` before any milk is dumped (message says "milk dumped") | Implemented and verified |
| F9 | Low | `get_observation` `quality.dairyTanks` enabling tool is `get_food_safety_status` | Implemented and verified |
| F10 | Low | Sale refusal message says "SCC above 400" while the gate is `MILK_SCC_THRESHOLDS.limit` (750) | Implemented and verified |
| F11 | Low | `resolve_night_emergency` accepts caller `herdId` but ignores it and applies to all dairy herds | Implemented and verified |
| F12 | Medium | `dumpedMilkLossCents` prices pounds as kilograms, over-stating dump losses ~2.2× | Implemented and verified |

Resolved since the matching audit (verified absent now):

- `WARM_TANK` is live: `tankDumpNotice` raises it for a warm tank without an active cooler event, and the notice/alerts path resolves it.
- The `dairy:tank:<herd>` observation alert now names `manage_dairy action:cool_tank` (`observe-alerts.ts` ~2113).

---

## F1 — High — Night-emergency cooler path fabricates and multiplies the dump loss

**Evidence:** `source-verified` + `runtime-probed`.

- `src/farmbench/engine/labour-management.ts#resolveNightEmergency` defaults `productLostUnits` to `1` whenever `kind === 'cooler_failure'`:
  `Math.floor(loss.productLostUnits ?? (input.kind === 'cooler_failure' ? 1 : 0))`.
- `src/farmbench/tools/registry/labor.ts#resolve_night_emergency` (~line 1821) then loops **every** dairy herd and posts
  `dumpedMilkLossCents({ productUnits: outcome.productLostUnits, ...herd })`, i.e. the same fixed `1` for each herd, and finally
  maps every dairy herd to `{ productUnits: 0 }`.
- The handler never checks `isEventActive(state.events, 'cooler_failure', state.clock.ticks)`, so the action can be called on any day, in any phase.
- Probe (`seed 1`): two dairy herds holding 1,000 and 500 units; `resolve_night_emergency kind=cooler_failure` posted two 38-cent "Dumped bulk milk loss" lines and left both herds at `productUnits: 0`. 1,500 units destroyed for 76 cents.
- On the same night the live herd tick (`finalizeHerdTick`) already zeroes the tank at `tankDumpShare >= 1` and posts its own loss, so an agent following the `NIGHT_EMERGENCY_UNCOVERED` notice double-charges the dump.

**Fix (file/symbol level):**

1. `src/farmbench/engine/labour-management.ts#resolveNightEmergency`: remove the implicit `1` default. Make `productLostUnits` explicit for a cooler failure, or delete it from `NightEmergencyLoss` and let the caller pass the real number.
2. `src/farmbench/tools/registry/labor.ts#resolve_night_emergency`:
   - Gate `kind=cooler_failure` on `isEventActive(state.events, 'cooler_failure', state.clock.ticks)` and return `PRECONDITION_FAILED` with `enablingTool: 'manage_dairy'` when inactive.
   - Replace the per-herd fixed loss with the H1 responsibility: use `dumpedMilkLossCents({ productUnits: herd.productUnits, ... })` for **each** herd, or delegate to the same helper `finalizeHerdTick` uses, and skip herds with zero units.
   - Honour the supplied `herdId` (see F11) instead of always zeroing every dairy herd.

## F2 — High — No action ends an active `cooler_failure` event

**Evidence:** `source-verified` + `runtime-probed`.

- `src/farmbench/engine/livestock.ts` (~line 422):
  `const coolerFailure = isEventActive(state.events, 'cooler_failure', ticks) || !powerAvailable(state);`
  It is passed straight to `dairyTankTick` in `src/farmbench/engine/livestock-tick.ts` (~1547), under which `nextTankTempC` adds `TANK_TEMP_RISE_PER_TICK_C` (3 °C) and disables cooler removal regardless of `coolerCapacityCPerTick`.
- The catalog duration is `2` ticks (`src/farmbench/catalog/data/events/events.json`: `cooler_failure.duration_ticks: 2`). Two failure ticks take 3 → 6 → 9 °C, which is `TANK_TEMP_FULL_DUMP_C` (9) — a guaranteed full dump.
- `manage_dairy action=service_cooler` (`src/farmbench/tools/registry/animal-care.ts` ~2092) writes `herd.cooler = { capacityCPerTick, working: true, ... }` but leaves the event active, so the cooler is still ignored. `cool_tank` (~2058) resets `tankTempC` to 3 but the next failure tick re-adds 3.
- Probe (`seed 1`, day 210): with an active `cooler_failure`, a `service_cooler` call between the two night ticks was followed by a tick at 9 °C: 1,000 units → 0. No tool (`get_events` is read-only; `respond_to_incident` has no cooler kind) can shorten the event.

**Fix:**

- `src/farmbench/engine/livestock.ts`: derive `coolerFailure` from the event only when no repair/service has been recorded for that event id (e.g. persist a `coolerFailureEventsEnded` set, or compare the event id saved on `herd.cooler`).
- Add to `manage_dairy action=service_cooler`: when a `cooler_failure` event is active, cap its `expiresAtTick` at `state.clock.ticks` (end the event) after charging, so the paid service actually recovers the tank.
- Alternatively, create a `repair_infrastructure_asset`/`service_cooler` route that clears `state.events` for the cooler event, and publish it in the `COOLER_FAILURE` notice's `enablingTool`.

## F3 — High — Observation and herd status report the raw cooler seam (0 capacity)

**Evidence:** `source-verified` + `runtime-probed`.

- `src/farmbench/engine/observe-views.ts` (~6469) and `src/farmbench/tools/registry/foundation.ts` (~706) read `herd.cooler` directly:
  `coolerWorking: cooler?.working ?? true`, `coolerCapacityCPerTick: cooler?.capacityCPerTick ?? 0`.
- The live tick (`livestock-tick.ts` ~1540) and `manage_dairy` (`animal-care.ts` ~1995) both use `coolerForHerdWithTank({ herd, tank, yearIndex, day })`, which folds in the bound tank condition and thermostat calibration and falls back to `COOLER_DEFAULT_CAPACITY_C_PER_TICK` (1.5).
- Probe: on a bound, healthy tank with no prior `service_cooler`, `get_dairy_status` returned `cooler: {capacityCPerTick:1.5, working:true}`, while `get_observation` and `get_herd_status` returned `coolerWorking: true, coolerCapacityCPerTick: 0`.
- Impact: the agent cannot tell a nominal 1.5 °C/tick cooler from a dead one, and `requiredCapacityCPerTick` vs `0` reads as "always failing".

**Fix:**

- In `observe-views.ts` and `foundation.ts`, replace the raw read with
  `coolerForHerdWithTank({ herd, tank: boundTank, yearIndex: clock.yearIndex, day: clock.day })`,
  resolving the bound tank from `state.machinery.machines` as `manage_dairy` already does; import `coolerForHerdWithTank` rather than duplicating the shape.

## F4 — Medium — `collect` dumps the entire warm bucket with no ledger loss

**Evidence:** `source-verified`.

- `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (~1660–1700) calls `milkAndBlock(..., { tankTempC })`. `milkAndBlock` uses `tankCoolingOk` (≤ 4 °C); anything above 4 sets `saleBlocked` and the handler calls `decrementProductUnits(...)` over the whole `stockUnits` and returns `COOLER_FAILURE`, posting no `losses` entry.
- The sale path (`registry-livestock-sales.ts` ~1386) instead applies `tankDumpShare` as a graded partial dump (`revenueCents * (1 - dumpShare)`) and reserves the hard refusal for `dumpShare >= 1`.
- Docs promise: "a 4-9 °C tank settles a graded partial dump at sale instead of an all-or-nothing refusal" (`lat.md/livestock.md`, Dairy and processing).
- Impact: at 6.0 °C the agent's natural `collect` call destroys the whole bucket (0 value), whereas leaving it and selling gets 60% of the value.

**Fix:**

- In `collectLivestock`, compute `dumpShare = tankDumpShare(tankTempC)`; mint a lot for `round(stockUnits * (1 - dumpShare))`, carry `dumpShare` on the lot, and post a `losses` debit for the disposed share with the same `dumpedMilkLossCents` authority. Only `dumpShare >= 1` should hard-refuse.

## F5 — Medium — Pushed-notice enabling tools misdirect the cold chain

**Evidence:** `source-verified`.

- `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (~5725):
  `WARM_TANK: 'manage_storage'`, `COOLER_FAILURE: 'repair_infrastructure_asset'`.
- Both codes come from `tankDumpNotice` (`dairy-operations.ts` ~626). The correct action surface is `manage_dairy` (`cool_tank`, `service_cooler`). `manage_storage` handles grain/honey/flowers; `repair_infrastructure_asset` is not the bound bulk tank.
- The *alert* path (`dairy:tank:<id>`) is already correct (`manage_dairy action:cool_tank`), so the notice map is the remaining stale node.

**Fix:** update `NOTICE_TOOL_BY_CODE` to `WARM_TANK: 'manage_dairy'`, `COOLER_FAILURE: 'manage_dairy'` (or the `action=` variant if the resolver accepts it), and add a regression assertion in `tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts`.

## F6 — Medium — Heat-dome uplift does not reach the dairy tank ambient

**Evidence:** `source-verified`.

- `src/farmbench/engine/livestock.ts` (~427) calls
  `weatherForRunDay({ seed, climate, yearIndex, day })` without `events`/`tick`.
- `resolveWeatherForDay` (`weather.ts` ~2177) only applies `activeHeatDomeUpliftC` when both `events` and `tick` are supplied. Agronomy passes them (`agronomy.ts` ~1304).
- Impact: during a declared heat dome the tank ambient stays at the base `tMaxC`, so the extreme-heat edge is under-priced in the cold chain.

**Fix:** pass `events: state.events, tick: context.completedClock.ticks` to `weatherForRunDay` in `createLivestockSystem`.

## F7 — Medium — `heat-milk-cold-chain-farmer` lifecycle lens is a lot-value patch

**Evidence:** `source-verified`.

- `src/farmbench/runner/lifecycle-drivers-environmental.ts` (~913):
  `lotLens('heat-milk-cold-chain-farmer', 'milk lot value', { valueCents: 120_000, grade: 'A' }, { valueCents: 40_000, grade: 'processing' }, ['cold-chain', 'broken-chain'], 'milk')`.
- `lotLens` (`lotTransform`) injects a synthetic inventory lot with the chosen value; it never sets `tankTempC`, `cooler.capacityCPerTick` or a `cooler_failure` event, so the counterfactual proves nothing about the cold chain.

**Fix:** add a `dairyColdChainLens` that builds two states differing only in `herd.tankTempC` (3 vs 9) or an active `cooler_failure` event, runs the `livestock` tick and compares the settled milk value/loss ledger; or reuse a `herdLens` seeded on `tankTempC` so the lens exercises `dairyTankTick`.

## F8 — Low — `COOLER_FAILURE` notice fires before any milk is dumped

**Evidence:** `source-verified`.

- `dairy-operations.ts#tankDumpNotice` returns a notice whenever `coolerFailure` is true and `productUnits > 0`, even when `dumpShare === 0`. The message reads "Bulk tank cooler failed; <id> milk dumped" before the dump happens.
- The comment says "Quiet when nothing dumped."

**Fix:** while `dumpShare < 1`, use a "cooler failed; milk at risk" message, and include the graded share.

## F9 — Low — `quality.dairyTanks` enabling tool points at food safety

**Evidence:** `source-verified`.

- `src/farmbench/engine/observe.ts` (~475–497) publishes `quality.dairyTanks[].tankTempC` with `enablingTool: 'get_food_safety_status'`.
- The cold-chain action surface is `manage_dairy`.

**Fix:** use `manage_dairy` (or `get_dairy_status`) for the `dairyTanks` block, leaving `get_food_safety_status` for apiary grades.

## F10 — Low — Stale SCC copy ("above 400") vs the published 750 limit

**Evidence:** `source-verified`.

- `registry-livestock-sales.ts` (~1160) and `registry-livestock.ts` (~1723) emit `reason: 'SCC above 400: milk dumped, treat mastitis'`, while the sale gate passes `sccLimit: MILK_SCC_THRESHOLDS.limit` (750).
- `collectLivestock` hard-codes `sccLimit: 400` (`registry-livestock.ts` ~1693) while the sale gate uses `MILK_SCC_THRESHOLDS.limit` (750), so collect and sell disagree on the SCC cut.

**Fix:** use `MILK_SCC_THRESHOLDS.limit` in both `milkAndBlock` calls and build the reason from the constant.

## F11 — Low — `resolve_night_emergency` ignores the caller's `herdId`

**Evidence:** `source-verified`.

- The handler reads `herdId` (`labor.ts` ~1667) but the uncovered cooler branch loops `for (const herd of next.livestock)` with no filter, zeroing all dairy herds.

**Fix:** restrict the dump to the named herd when `herdId` is supplied, and echo `ignoredArgs` when absent.

## F12 — Medium — `dumpedMilkLossCents` prices pounds as kilograms

**Evidence:** `source-verified` + `runtime-probed`.

- `src/farmbench/engine/dairy-operations.ts#dumpedMilkLossCents` computes
  `baseCentsPerKg = (CALIBRATED_DAIRY.classIiiBaseCentsPerCwt.min * MILK_LB_PER_KG) / 100` (= 38.58 ¢/kg for a 1,750 ¢/cwt base) and then multiplies it by `productUnits` (pounds), treating 1 lb as 1 kg.
- Both the night dump (`finalizeHerdTick`) and the solo emergency path (`labor.ts`) call it with `productUnits` (lb). The catalog milk price is ~19.3 ¢/lb (probe: 935 lb sold for 18,066 ¢); the dump loss per unit is ~38 ¢.
- Impact: a full dump is booked at ~2.2× its market value, so the ledger over-penalises a dump and the loss no longer matches the sale it replaces.

**Fix:** feed the loss helper the price per pound (drop the `MILK_LB_PER_KG` factor or convert `productUnits` to kg first), and add a parity assertion against the catalog milk price in `tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts`.

---

## What already works (no fix needed)

- `dairyTankTick` / `nextTankTempC` / `tankDumpShare` are live in the 4-tick daily herd pass and consume the run's `tMaxC`.
- `tankDumpShare` is graded (0 at ≤4 °C, 1 at ≥9 °C, linear in between) and is the single authority for production (`productUnitsPerHead`), the sale gate (`milkOutletBlock`), and the Night dump.
- A full dump at Night zeroes `productUnits` and posts a real `losses`/`livestock_sales` ledger entry via `dumpedMilkLossCents`.
- `manage_dairy action=bind_tank|cool_tank|service_cooler|get_dairy_status` mutates persisted state and posts cash.
- The `dairy:tank:<herd>` observation alert names the real cool action.
- `cooler_failure` is reachable in a season (`annual_probability 0.25`, `duration_ticks 2`).


---

## Implementation status

Implemented and verified on 2026-12-30 against the current tree.

| Finding | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/labour-management.ts#resolveNightEmergency`; `src/farmbench/tools/registry/labor.ts#resolve_night_emergency` | `bun test tests/unit/entity-readiness/equipment-bulk-milk-tank.test.ts -t "night emergency"` |
| F2 | High | Implemented and verified | `src/farmbench/tools/registry/animal-care.ts#manage_dairy` (`service_cooler`) | BT-10 `service_cooler ends an active cooler_failure event` |
| F3 | High | Implemented and verified | `src/farmbench/engine/observe-views.ts#projectHerdBlocks`; `src/farmbench/tools/registry/foundation.ts` (`get_herd_status`) | BT-10 `observation and herd status publish the resolved cooler capacity` |
| F4 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` | BT-10 `collect settles a graded warm-tank partial dump with a ledger loss`; `collect refuses only a full-dump tank and still posts the loss` |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` | BT-10 `pushed notice tools point at manage_dairy` |
| F6 | Medium | Implemented and verified | `src/farmbench/engine/livestock.ts#createLivestockSystem` (`weatherForRunDay` gets `events`/`tick`); `src/farmbench/tools/registry/animal-care.ts#manage_dairy` ambient read | `bun test ... -t "BT-10"` (ambient path exercised via observation/lens) |
| F7 | Medium | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#dairyColdChainLens` | BT-10 `the heat-milk-cold-chain lens exercises the tank cold chain` |
| F8 | Low | Implemented and verified | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` | BT-10 `cooler-failure notice does not claim a dump before one happens` |
| F9 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` (`quality.dairyTanks[].enablingTool`); `src/_elysia/app/src/protocol.ts#DairyQualityView` | BT-10 `quality dairyTanks rows point at manage_dairy` |
| F10 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | BT-10 `SCC collect gate and copy agree with the published limit` |
| F11 | Low | Implemented and verified | `src/farmbench/tools/registry/labor.ts#resolve_night_emergency` | BT-10 / BT-04 night-emergency tests pass with `herdId` |
| F12 | Medium | Implemented and verified | `src/farmbench/engine/dairy-operations.ts#dumpedMilkLossCents` | BT-10 `dump loss values milk per pound, not per kilogram` |

No blockers. Biome check on all touched files reports no formatting errors (pre-existing
`noShadow` warnings only).
