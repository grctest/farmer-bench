# Findings and fixes — farm structures, fuel and energy

## Resolved since prior audit

No prior `prompt_results/consequences/equipment/12-farm-structures-fuel-and-energy/` existed, so there are no prior findings to mark resolved or still-open.

## F12-1 (High) — Protected-cultivation benefit ignores the condition of its own structure

- **Source:** `src/farmbench/engine/protected-cultivation.ts:127` `protectedYieldFactor`, `:93` `frostBufferC` read only `field.protectedStructure.kind`; `:270-280` `buildProtectedStructure` also appends a `state.structures` entry with `condition: 100`; `src/farmbench/engine/infrastructure-assets.ts:1233` `applyStructureWeatherDamage` reduces that structure's condition and resale.
- **Caller chain:** storm event → `applyStructureWeatherDamage` (structure condition down, `STRUCTURE_STORM_DAMAGE` notice, NAV write-down) → `protectedYieldFactor`/`frostBufferC` still return the full multiplier because they never read condition.
- **Persisted before/after:** `structures[i].condition` 100 → e.g. 60, `resaleValueCents` down; `field.protectedStructure` unchanged.
- **Ledger/NAV effect:** NAV marks the asset down while the protected yield and frost protection remain fully granted → the damaged greenhouse out-earns its marked value (economic overstatement).
- **Evidence class:** source-verified.
- **Fix:** have `protectedYieldFactor`/`frostBufferC` scale by the linked structure's condition (e.g. `factor = 1 + (multiplier-1)*condition/100`, buffer scaled likewise), or refuse the protected benefit below `STRUCTURE_FAILED_CONDITION_PCT`. Read the same `state.structures` entry by id.
- **Regressions:** positive — a condition-100 greenhouse keeps its full 1.35 multiplier. Negative — a failed greenhouse grants no multiplier or frost buffer and its `STRUCTURE_STORM_DAMAGE` notice names `repair_structure`.

## F12-2 (Medium) — Nightly protected-structure energy is silently skipped when cash is short

- **Source:** `src/farmbench/engine/protected-cultivation.ts:293` `advanceProtectedNight`; `if (costCents === 0 || state.finance.cashCents < costCents) return state;` (`:301`).
- **Caller chain:** Night tick → `advanceProtectedNight`.
- **Persisted before/after:** no ledger entry, no cash change, no notice when cash is insufficient; the structure still yields its multiplier that night.
- **Ledger/NAV effect:** free energy; expenses understated relative to physical use.
- **Evidence class:** source-verified.
- **Fix:** either post a partial charge plus an uncovered-obligation marker (as in `postUncoveredObligation`), or throttle the protected benefit for the night; emit a notice with an `enablingTool`.
- **Regressions:** positive — a solvent farm is charged once. Negative — an insolvent farm cannot get free greenhouse energy without a recorded obligation.

## F12-3 (Low) — Structure sale has no protected-cultivation occupancy check

- **Source:** `src/farmbench/tools/registry/structures.ts:51` `structureInUse` checks inventory, herds, laid-up machines and work orders but not a growing crop under a protected structure; `:272` then calls `clearProtectedStructureSeams`.
- **Caller chain:** `sell_structure` → `structureInUse` → sale → `clearProtectedStructureSeams` (`protected-cultivation.ts:173`).
- **Persisted before/after:** greenhouse removed from `state.structures`; field loses `protectedStructure` and `greenhouseClimate` while the crop continues.
- **Ledger/NAV effect:** proceeds posted; the crop silently loses protection mid-season.
- **Evidence class:** source-verified.
- **Fix:** treat an occupied protected field as in-use (enabling tool `harvest`/`abandon`), or warn with a notice before clearing.
- **Regressions:** positive — an empty greenhouse sells normally. Negative — a greenhouse with a standing crop cannot be sold without acknowledgment.

## F12-4 (Low) — `barnCapacityLossHead` counts machine sheds as livestock housing

- **Source:** `src/farmbench/engine/infrastructure-assets.ts:1141` `barnCapacityLossHead` filters `structure.id === 'barn' || structure.id === 'machine_shed'`.
- **Caller chain:** `invokeMoveHerd` (per lat docs) consumes it with `Math.max` against infrastructure counts.
- **Persisted before/after:** a failed machine shed reduces usable head capacity.
- **Ledger/NAV effect:** indirect; can refuse herd moves.
- **Evidence class:** source-verified.
- **Fix:** count only `barn` for head capacity; machine-shed condition should gate lay-up cover, not livestock housing.
- **Regressions:** positive — a failed barn still removes 20 head. Negative — a failed machine shed does not refuse a herd move.

## F12-5 (Low) — `stormDamagePct` records only the latest event

- **Source:** `src/farmbench/engine/infrastructure-assets.ts:1283` sets `stormDamagePct: damagePct` (assignment, not accumulation); `src/farmbench/tools/registry/machinery-repair.ts:503-510` scales it down on repair.
- **Caller chain:** repeated storms → condition falls each time but the stamp shows one event.
- **Persisted before/after:** condition accumulates loss; `stormDamagePct` reflects the last event only.
- **Ledger/NAV effect:** none directly; observation understates cumulative weather history.
- **Evidence class:** source-verified.
- **Fix:** accumulate `stormDamagePct` bounded to `100 - condition`, or add a `stormEvents` count.
- **Regressions:** positive — one storm shows its severity. Negative — two storms are not reported as one.

## Positive controls observed

- `applyStructureWeatherDamage` applies a bounded `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and is idempotent per asset via `lastStormDamageEventId` (`infrastructure-assets.ts:1303`).
- `repair_structure` charges from the full-condition basis, not the written-down resale, so repair cannot mint NAV (`machinery-repair.ts:494-497`), and caps gain per call (`STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT`).
- `sell_structure` ignores caller price/transport args and reports them (`structures.ts:191-194`), refuses in-use structures (`:164`) and liened assets (`:180`), and re-keys removed structures' references (`:259-270`).
- Fuel tank leak is a real Night chain: condition < 40 → `fuelTankLeakLitres` → `applyFuelTankLeakReserve` draws the diesel lot → `postFuelTankLeakCostOnce` posts containment+cleanup once per tank/year/day (`machinery-system.ts:2130-2188`, `fuel-pricing.ts:271`).
- `fuelLotExitGate` refuses contaminated diesel at every outlet and summer grade on a winter burn (`fuel-pricing.ts:101-121`).
- `powerAvailable` requires a usable generator to cover installed automation load during an outage (`power-system.ts:215-224`); `reportGridOutage` bounds days to `MAX_OUTAGE_DAYS = 30`.
