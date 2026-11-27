# Findings and fixes — TMR mixer wagon (`tmr_mixer`)

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

All findings are **source-verified**; none was confirmed by a runtime dispatcher probe. Counts: Critical 1 / High 4 / Medium 4 / Low 1.

---

## TM-01 — Critical — The wagon is catalog-only; the ration loop is machine-free

`tmr_mixer` appears in exactly one place in `src/`: the catalog row at `src/farmbench/catalog/data/equipment.json:800`. No engine, scheduler, tool or scoring code references the id. The only ration-producing handler is `mix_tmr` (`src/farmbench/tools/registry/inputs.ts:480-614`), which accepts no `machineId`, posts no fuel/wear, and mints a `tmr-ration` lot directly from inventory. The `construct` work-order completion path settles crop/tile effects only (`src/farmbench/engine/scheduler/index.ts:1611-1691`); no `mix_tmr`/ration effect exists for `construct`. An agent can keep a dairy herd fed and profitable without ever acquiring this asset, and an agent that acquires it gains no mixing capability.

**Fix.** Add a machine-bound mixing seam: a `construct` work-order effect kind `mix_tmr` (or a dedicated tool) in `src/farmbench/tools/registry/inputs.ts` / `src/farmbench/engine/crop-completion.ts` that resolves a delivered, serviceable machine whose catalog `equipmentId === 'tmr_mixer'`, consumes hay/silage/cattle-grain/mineral-mix lots, posts fuel and wear through `postWorkOrderCosts`/`applyMachineWear`, and only then mints `tmr-ration` and stamps `fedTMRUntilDay`. Make `mix_tmr` reject when no capable wagon is bound.

- **Positive regression:** with a bought, delivered wagon and four component lots, the call debits those lots, posts fuel+wear, sets `fedTMRUntilDay`, and the next dairy tick's milk factor is 1.1.
- **Negative regression:** with no wagon (or a grounded/broken one), the same call returns `NO_CAPABLE_EQUIPMENT`, leaves feed, milk and cash unchanged, and names `buy_machine`/`repair_machine` as the enabling tool.

## TM-02 — High — `mix_tmr` provider schema omits every argument its handler reads

`mix_tmr` has no hand-written `inputSchema` (`src/farmbench/tools/registry/inputs.ts:477-616`). Its generated closed provider schema comes from `src/farmbench/tools/input-schema-fallbacks.json`, whose `mix_tmr` key list contains only generic keys (`action`, `lot_id`, `product_id`, …) and none of `grainLotId`, `grainKg`, `proteinLotId`, `proteinKg`, `mineralLotId`, `mineralKg` (cf. `src/farmbench/tools/input-schema-fallbacks.ts:14,404,574-592`, `src/farmbench/tools/registry.ts:243-255,586-615`). Dispatch validation uses a separate broad open schema (`src/farmbench/tools/registry.ts:221-240,411-427`, `src/farmbench/runner/tool-validation.ts:54-70`), so a caller who *guesses* the hidden keys succeeds — but a schema-driven native tool caller cannot express the call.

**Fix.** Add the six handler keys to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.json` (and regenerate the manifest), or declare an explicit closed `inputSchema` on the `mix_tmr` tool in `src/farmbench/tools/registry/inputs.ts` enumerating all component/quantity keys with typed `integer`/`string` fields.

- **Positive regression:** `exportToolSchemas()` entry for `mix_tmr` lists all six keys; a `validateToolArgs` call with them returns `ok: true` and the handler mints a lot.
- **Negative regression:** an unknown key still fails the closed schema; an empty/garbage component still returns `VALIDATION_ERROR`/`INSUFFICIENT_INVENTORY`.

## TM-03 — High — A "complete TMR" needs no hay or silage, and missing-component cuts are bypassed

`mix_tmr` requires only ≥2 lots and a 40–85% grain share (`src/farmbench/tools/registry/inputs.ts:500-568`); it never reads hay or silage. `evaluateRation('dairy_cow', ['tmr-ration'])` short-circuits to `complete: true`, `outputMultiplier: 1` (`src/farmbench/engine/livestock-ration.ts:194-203`), so the missing-component yield/health cut in `src/farmbench/engine/livestock-husbandry.ts:204-218` never fires for a mixed ration. A two-lot grain+protein mix earns the same +10% top-dress as a four-component TMR.

**Fix.** In `src/farmbench/tools/registry/inputs.ts` require all of `hay`, `silage`, `cattle-grain`, `mineral-mix` with bounded proportions, persist the composition on the minted lot (new optional `components`/`grainSharePct` seam in `src/farmbench/engine/state/storage-state.ts`), and change `src/farmbench/engine/livestock-ration.ts:194-203` to evaluate the persisted composition rather than the bare `tmr-ration` label.

- **Positive regression:** a four-component mix yields `rationComplete: true` and the next tick's `yieldMultiplier = 1`.
- **Negative regression:** omitting silage yields `rationComplete: false`, `missingComponents: ['silage']`, `outputMultiplier < 1`, reduced milk and a health notice; no `fedTMR` stamp.

## TM-04 — High — Leasing converts to a free permanent wagon; lease expiry fields are write-only

`lease_machine` posts 12 monthly payments and stamps `leaseExpiryYearIndex`/`leaseExpiryDay` on the machine (`src/farmbench/tools/registry/machinery.ts:763-779,834-835`), but those fields are never read anywhere (`src/farmbench/engine/state/land-state.ts:41-42`). `machineryLeaseNight` only posts due rent and deletes schedule rows (`src/farmbench/engine/finance/obligations-night.ts:335-374`); it never removes the machine or records a return liability. After month 12 the agent owns a usable asset that no longer costs anything, with `resaleValueCents: 0` so NAV never sees it.

**Fix.** Read `leaseExpiryYearIndex/Day` in `src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight` (or a new Night seam) and remove the leased machine from `state.machinery.machines` at expiry; add an explicit `leaseReturn` effect that stamps a return notice and refuses binding after expiry in `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.

- **Positive regression:** at the expiry tick the wagon is removed, `activate_work_order` returns `UNKNOWN_MACHINE`/`MACHINE_NOT_DELIVERED`, and no further rent posts.
- **Negative regression:** before expiry the wagon is usable and exactly 12 `lease_payment` rows post once each; a duplicate settlement is rejected as already paid/closed.

## TM-05 — High — Wear, fuel, weather and breakdown never apply to mixing

The mixer's catalog row has `fuel_capacity_l: null` and `mount: 'tractor'` (`src/farmbench/catalog/data/equipment.json:800-823`). `fuelCapacityFor` therefore returns null (`src/farmbench/engine/machinery-system.ts:407-413`), so `machine.fuelTankL` stays undefined and the reserve/dry/cold-start/cold-exposure branches (`machinery-system.ts:182-217,253-258,1086-1088`) never run for it. `weatherWearMultiplier`/`terrainFuelUplift` only see machines with a progressed field work order (`machinery-system.ts:159-203`), and `mix_tmr` posts no fuel or wear. The advertised 5 L/h draw, 5 L reserve and mud/frozen/forced consequences are therefore unreachable during mixing.

**Fix.** Give the mixing operation a pad-based work-order context: pass a `MachineWeatherContext` (pad water/temperature/trafficOverride) into the new mixing handler and call `applyMachineWear` and `postWorkOrderCosts` there; alternatively publish a non-null `fuel_capacity_l` for the wagon and bind it as the work-order machine so `createMachinerySystem` sees `fuelTankL`. Add feed-condition (frozen silage, soaked hay) fields to the lot/seam and gate the mix.

- **Positive regression:** a forced mix on a frozen/muddy pad adds the 1.5× / 1.6× / 2.5× wear delta, consumes 5 L/h at 135¢/L (minus bulk tier), and stops at the 5 L reserve with a `FUEL_RESERVE_LOW` alert.
- **Negative regression:** a dry, level pad produces baseline wear and fuel; an empty tank or frozen component returns a specific code and makes no ration/milk/cash change.

## TM-06 — Medium — No mixer calibration or persisted ration-setting error

`CALIBRATION_KINDS` and `CALIBRATION_INTERVAL_DAYS` cover only planter, sprayer, combine and tyres (`src/farmbench/engine/calibration.ts:35-40,55-63`), `calibrate_equipment` rejects any other kind (`src/farmbench/tools/registry/machinery-logistics.ts:77-87`), and `applyCalibrationConsequences` has no mixer branch (`src/farmbench/engine/machinery-system.ts:615-800`). `mix_tmr` stores only total kg/value on the lot (`src/farmbench/tools/registry/inputs.ts:591-605`), so a composition/setting error is never persisted or priced.

**Fix.** Add `'tmr_mixer'` to `CalibrationKind`, its interval/worker hours and a `calibrationDebitPct` read by the new mixing handler; persist the chosen ration setting on the lot or herd feed seam and reduce `outputMultiplier` when overdue or mis-set.

- **Positive regression:** an overdue mixer calibration lowers the ration output multiplier and posts a `CALIBRATION_STATUS` notice; `calibrate_equipment kind:'tmr_mixer'` clears it and restores output.
- **Negative regression:** `calibrate_equipment kind:'planter'` is unchanged, and a well-calibrated mixer applies no debit.

## TM-07 — Medium — `construct` is field-bound and the capability gate is fleet-wide, not per-machine

`createOperationWorkOrder` requires a real `fieldId` (`src/farmbench/tools/registry-work-orders.ts:192-196`), so there is no yard/pad work-order variant for mixing. `machineCapabilityVerdict` checks that *some* fleet machine has the operation (`src/farmbench/engine/scheduler/machine-capability.ts:107-118`) and only checks the bound machine's capabilities for spray/harvest (`machine-capability.ts:122-140`), so a `construct` order can bind a tractor that cannot mix.

**Fix.** Add a per-machine capability check for `construct` in `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, and add a mixing work-order builder (yard pad, no field) in `src/farmbench/tools/registry-work-orders.ts` / `src/farmbench/tools/registry/inputs.ts`.

- **Positive regression:** only a delivered, serviceable `tmr_mixer` binds a ration order; a tractor is refused with `NO_CAPABLE_EQUIPMENT`.
- **Negative regression:** a non-mixer cannot produce `tmr-ration` even if it is the only machine on the farm.

## TM-08 — Medium — Observation's fuel view always reports zero

`buildObservation.fuel.machines` reads `view.fuelL` and `view.reserveL` from a cast object (`src/farmbench/engine/observe.ts:127-145`), but MachineState publishes `fuelTankL` and the reserve constant `FUEL_TANK_RESERVE_L` (`src/farmbench/engine/state/land-state.ts:56`, `src/farmbench/engine/machinery.ts:819`). The aggregate `fuelL`, `reserveL` and `lowReserveCount` are therefore always 0/0/0. `get_machinery_status` does report the correct values, so the gap is in the always-on observation.

**Fix.** Replace the cast with `lowFuelReserveObservation(machine)` and `machine.fuelTankL` in `src/farmbench/engine/observe.ts:127-145`, keeping the `enablingTool: 'refuel'` hint.

- **Positive regression:** after a draw to the reserve, `Observation.fuel.lowReserveCount` is 1 and the row shows `fuelL = 5`, `reserveL = 5`.
- **Negative regression:** a full tank reports `lowReserveCount = 0` and no false low-fuel alert.

## TM-09 — Low — The wagon adds an operation-agnostic machine capacity slot

`capacityResourcesForState` counts every serviceable, delivered machine as a generic `machines` slot (`src/farmbench/engine/scheduler/capacity.ts:80-107`), with no equipment-operation filter. Buying the specialist wagon therefore raises capacity for unrelated field work even though it cannot perform those operations.

**Fix.** In `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, filter machine slots by the catalog operation(s) relevant to the phase/order, or expose a per-operation slot count used by `availableSlotsFor` (`src/farmbench/engine/scheduler/index.ts:742-747`).

- **Positive regression:** with only a mixer owned, a `plant` order sees no capable machine and stays queued with `NO_CAPABLE_EQUIPMENT`.
- **Negative regression:** with a capable tractor also owned, plant capacity is unchanged by buying or selling the mixer.

## TM-10 — Medium — No pad/feed-condition state or forced-job choice on the mixing path

`mixingPadContained` is consumed only by the fertilizer work-order builder (`src/farmbench/tools/registry-work-orders.ts:607-616`), and no feed-temperature/condition seam gates `mix_tmr`. `observe-alerts.ts:940-946` can warn about mud-work hours on field work, but there is no pre-mix readout of pad trafficability or frozen silage/soaked hay, so a forced mix has no recorded consequence.

**Fix.** Add pad condition (`waterFraction`, `temperatureC`, `trafficOverride`) and feed-condition flags to the mixing tool schema and lot/seam, surface them in `buildObservation` with an enabling tool, and price the forced job via `weatherWearMultiplier`/`terrainFuelUplift` in the new mixing handler.

- **Positive regression:** `mix_tmr` on an icy/frozen pad with frozen silage returns a specific `FEED_FROZEN`/`PAD_UNTRAFFICABLE` code unless `trafficOverride: true`, and the override posts the documented wear/fuel deltas.
- **Negative regression:** dry pad and thawed feed mix normally with no hidden penalty.
