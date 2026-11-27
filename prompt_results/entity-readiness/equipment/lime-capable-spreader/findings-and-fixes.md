# Findings and fixes — Lime-capable spreader

Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

**source-verified** = read directly from current `src/` and `lat.md/` files at audit time. **source-derived** = deterministic arithmetic over source literals (can prove an impossibility, never runtime success). **committed-artifact** = dated evidence in the repo (README/CHANGELOG/lat.md reports); not proof of today's behaviour. **runtime-probed** = a probe actually executed by this auditor: **none were run in this audit**.

Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic, hidden state or agent friction; Low = localised schema/document/helper drift.

## Ranked findings

#### LIME-01 — The advertised 400 kg 'hopper capacity' is actually a weight stamp [High]

Evidence class: source-verified. `lime_spreader_kit.weightKg = 400` (`machinery.ts:972-977`) feeds `factoryOptionsAdjustments` and the planting-compaction/fuel-weight seams (`machinery.ts:1029-1039, 1048-1065`); no per-order lime tonnage cap reads it. `applyLimeWorkOrder` debits whatever `effectData.tonsPerAcre × order.acres` demands (`crop-operations.ts:390-419`), bounded only by on-hand inventory.

**Fix:** Add a `limeHopperCapacityKg` stamp on the kitted spreader and a `SPREADER_CAPACITY_EXCEEDED` refusal in the lime work-order path (`registry-work-orders.ts:513-524`), or retitle the option as ballast weight.

**Positive regression:** A 12.2 m pass requiring 500 kg with a 400 kg cap is refused with an enabling tool.

**Negative regression:** A 400 kg or smaller pass is accepted and debits the exact on-hand tonnes.

#### COMMON-01 — A second purchase of the same equipment id is not refused [Medium]

Evidence class: source-verified. `buy_machine` dedupes only `milking_parlor` (`src/farmbench/tools/registry/machinery.ts:989-999`); all other ids, including every machine in this batch, can be bought repeatedly because the unique `machineId` is freshly issued (line 939) and `DUPLICATE_MACHINE` only checks that id (lines 983-987). The prompt's 'refuses a second purchase' is therefore false for this entity.

**Fix:** Generalise the `DUPLICATE_EQUIPMENT` branch in `buy_machine` (`src/farmbench/tools/registry/machinery.ts:989-999`) to any `equipmentId`, keeping `DUPLICATE_EQUIPMENT` + `enablingTool: 'sell_machine'`; keep the used/new distinction if a second used unit is intentionally legal.

**Positive regression:** Buy one entity, expect OK and one owned machine; attempt a second buy of the same id, expect `DUPLICATE_EQUIPMENT` and unchanged cash.

**Negative regression:** Buy a different equipment id after the first, expect OK; sell the first then rebuy, expect OK.

#### COMMON-06 — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema [Medium]

Evidence class: source-verified. `buy_machine` reads `recommendationId` (`registry/machinery.ts:1029`) and enforces freshness/match, but the generated closed fallback key set for `buy_machine` in `src/farmbench/tools/input-schema-fallbacks.json` omits it; `exportToolSchemas` (`registry.ts:802-820`) publishes that closed schema, so a provider-driven call cannot use the advice-consumption path.

**Fix:** Add `recommendationId` (and any snake_case alias the handler accepts) to the `buy_machine` key list in `input-schema-fallbacks.json`; regenerate the schema manifest.

**Positive regression:** A provider call with a fresh persisted `recommendationId` passes validation and returns `recommendationConsumed`.

**Negative regression:** A stale or mismatched id still returns `STALE_ADVICE`/`VALIDATION_ERROR` without debiting cash.

#### COMMON-07 — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only [Medium]

Evidence class: source-verified. Every implement in this batch publishes `fuel_capacity_l: null` in `equipment.json`, and `buy_machine` only stamps `fuelTankL` for irrigation/loader families (`registry/machinery.ts:1253-1265`). `FUEL_RESERVE_INSUFFICIENT` (`registry-work-order-activation.ts:943-970`) and `fuelBurnAgainstReserve` (`machinery.ts:1221-1241`) therefore gate the power unit; an 'empty implement tank' is not a modelled state.

**Fix:** Either stamp tractor-derived `fuelTankL` on the bound implement at configure time, or document in `lat.md/machinery-labor.md` that fuel is tractor-mediated and the implement refuels via its power unit.

**Positive regression:** A fuelled tractor pulls the implement and the order progresses; a dry tractor pauses with `FUEL_RESERVE_INSUFFICIENT`.

**Negative regression:** An implement with no tank can still be bound and worked when its tractor has usable litres above 5 L.

#### COMMON-08 — Night lay-up needs a covered shed and an explicit request in `standard` [Medium]

Evidence class: source-verified. `applyMachineLayUp` (`machinery-system.ts:1541-1620`) skips a machine when `coveredShedForNightLayUp` returns null (lines 1520-1539) and, under `standard`, when `layUpRequested !== true` (line 1551). The 8,500¢ charge (`MACHINE_LAY_UP_COST_CENTS`, line 1455) only posts when those prerequisites hold, so a lay-up can silently not happen.

**Fix:** Make `lay_up_machine` return a specific `NO_COVERED_SHED`/`NOT_REQUESTED` code and publish the shed prerequisite in `buildObservation`/`get_machinery_status`.

**Positive regression:** With a serviceable `machine_shed` and a requested lay-up, Night posts 8,500¢ and sets `laidUp`.

**Negative regression:** With no shed, Night makes no posting and the unit remains bindable; agent sees an enabling code.

#### LIME-02 — Stale-lime and pH-sufficiency status are published but not a hard booking gate [Medium]

Evidence class: source-verified. `buildObservation` reports `limeStatus`/`limeStale` (`observe.ts:769, 809`) and settlement reads `limeStaleStatus` (`crop-completion.ts:1756-1773`), but `createOperationWorkOrder` only requires a `lime_soil`/`fertilize_soil` plan (`registry-work-orders.ts:513-524`); stale lime or an already-sufficient pH is not refused.

**Fix:** Add an agronomic-window check in `createOperationWorkOrder` for `lime_soil` that refuses a sufficient-pH field or stale lime with an explicit code and enabling tool.

**Positive regression:** pH 5.2 with fresh lime → order accepted; pH 6.8 with stale lime → refused.

**Negative regression:** A refused order leaves inventory, pH and cash unchanged.

#### COMMON-02 — Three prompt-cited machinery-system symbols are module-private, not exported [Low]

Evidence class: source-verified. `applyMachineLayUp` (`machinery-system.ts:1541`), `runScheduledMaintenance` (line 1724) and `applyCalibrationConsequences` (line 931) are private `function` declarations; only `createMachinerySystem` is exported (line 217). They are live internally (call sites 511, 516, 521) but cannot be imported by the cited path.

**Fix:** Export the three functions from `src/farmbench/engine/machinery-system.ts` (or correct the citation to `createMachinerySystem` as the live caller).

**Positive regression:** Import `applyMachineLayUp` from the cited path in a unit fixture and call it with a clock; expect a state change.

**Negative regression:** A Night tick through `createMachinerySystem` still performs lay-up/service/calibration with no duplicate charge.

#### COMMON-03 — `configureToolEntries` is a barrel alias, not a second registration [Low]

Evidence class: source-verified. `src/farmbench/tools/registry/machinery.ts:128` re-exports `configureMachineToolEntry` as `configureToolEntries`; `TOOL_REGISTRY` asserts unique names (registry.ts:633-640). No shadow tool exists.

**Fix:** Document the alias at `lat.md/tool-catalog.md` or rename the canonical export; do not add a second tool entry.

**Positive regression:** `findTool('configure_machine')` resolves exactly one entry with `action: 'configure'`.

**Negative regression:** A second registration with the same name would throw `duplicate tool name in registry`.

#### COMMON-04 — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` [Low]

Evidence class: source-verified. `auctionRealisedGrossCents` (`machinery.ts:1560-1616`) returns gross = book × condition × hours × age × ±10% noise. The 3% commission and 15,000¢ transport are applied by `auctionSettlement` (lines 1711-1729), called by `sell_machine` (`registry/machinery.ts:1531-1534`) and the auction tool. `lat.md/machinery-labor.md` documents this separation explicitly.

**Fix:** Keep the split but correct the prompt/docs to cite `auctionSettlement` for fees; add a regression asserting net = gross − 3% − 15,000¢.

**Positive regression:** Auction quote with known book/condition; expect gross from the helper and net from settlement.

**Negative regression:** Zero realised gross; expect net clamped to 0 and no negative cash posting.

#### COMMON-05 — Repair downtime is not simply '2 or 4 days' [Low]

Evidence class: source-verified. `repairDowntimeDays` (`machinery.ts:824-852`) = (2 if gain ≤20 else 4) + parts delay (0 stocked / 2 baseline / 5 peak, `repairPartsDelayDays` lines 810-816) − 1 express − 1 yard, floored at 1. The prompt's '2 or 4 days' omits the delay and discounts.

**Fix:** Update the prompt citation and add a table-driven regression over `conditionGain`, `partsInStock`, `peakSeason`, `express`, `vendor`.

**Positive regression:** Gain 10, stocked, baseline, dealer, non-express → 2 days; gain 30, ordered, peak → 4+5=9 days.

**Negative regression:** Gain 0 → `RangeError`; vendor other than yard/dealer → `RangeError`.

#### COMMON-09 — Invariants are checked at effect/tick boundaries, not by every tool handler [Low]

Evidence class: source-verified. `assertStateInvariants` is called by `applyEffects` (`effects.ts:115`) and `runTick` (`tick.ts:103`); the dispatcher does not call it after each `tool.invoke` (`runner/dispatcher.ts:1420-1465`). Handlers returning a state without posting effects are validated at the next phase boundary rather than synchronously.

**Fix:** Call `assertStateInvariants` on the post-invoke state in `invokeToolCore` when `result.stateChanged`, classifying any throw as a harness fault.

**Positive regression:** A handler that would write negative cash is rejected in the same call.

**Negative regression:** Normal successful handlers remain byte-identical across a phase boundary.

