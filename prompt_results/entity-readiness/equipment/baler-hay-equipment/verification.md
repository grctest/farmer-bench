# Verification — Baler + hay equipment

## Method

Source-first audit of the current tree at `/workspace/farmer-bench` (direct reads and grep; the `lat` CLI is not installed and `lat.md` was read as design intent only). I followed the public tool → schema/registry → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants chain for the baler. I did not run `bun test`, the full check chain, or a live model provider, and no dispatcher probe was authorized.

## Sources read

- `src/farmbench/catalog/equipment.ts`, `src/farmbench/catalog/data/equipment.json`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `fuel-pricing.ts`, `forage.ts`, `forage-constants.ts`, `crop-operations.ts`, `crop-completion.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`, `scoring.ts`, `ledger.ts`, `tick.ts`, `observe.ts`, `state/invariants.ts`, `labor-system.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-repair.ts`, `machinery-logistics.ts`, `machinery/hire-contractor.ts`, `registry/scheduler.ts`, `registry-work-orders.ts`, `registry-work-order-forage.ts`, `registry-work-order-activation.ts`, `input-schema-fallbacks.ts`
- Design docs: `lat.md/machinery-labor.md`, `crops.md`, `crop-operations.md`, `scheduler.md`, `tool-plumbing.md`, `invariants.md`, `state-model.md`, `scoring.md` (as intent, per the brief)

## Evidence classes used

- **source-verified** for every claim tied to a file/symbol above.
- **committed-artifact** not used for this entity.
- **runtime-probed:** none.
- **historical:** prior prompt notes (BALER-CAL-DEAD) treated as leads only; re-derived from source.

## Prior-audit items checked

| Item | Status in current source |
|------|--------------------------|
| COMMON-06 `recommendationId` in buy schema | Resolved: `fallbackArgKeysFor` admits it (`input-schema-fallbacks.ts`); buy handler reads it (`registry/machinery.ts:1005`). |
| COMMON-08 lay-up silent no-op | Resolved: `lay_up_machine` returns `NO_COVERED_STORAGE`/`SHED_FAILED` and posts one 8,500¢ line. |
| Invariants only at effect boundaries | Resolved: `assertStateInvariants` runs on post-invoke state in `runner/dispatcher.ts`. |
| F-EQ-02 odometer only in realism | Resolved: `applyMachineOdometer` runs in the unconditional Night pass (`machinery-system.ts:674`). |
| Bale/forage loop record-only | Resolved: `applyForageWorkOrderCompletion` settles graded lots. |
| BALER-CAL-DEAD | **Still open, re-scoped:** the debit is live but bound to the tractor; the notice-path lookup is dead (BALER-01). |

## Claims not verified / not performed

- No runtime dispatch of `buy_machine`, `start_work_order`, `manage_forage`, `repair_machine`, auction or lay-up.
- Economic viability for any seed is not established; catalog prices are `estimate`/`low`.
- Breakdown rolls and auction noise are seeded RNG paths, not exercised.
- Second-year persistence is structural, not run.

## Enhancement pass

**Re-verified (source-verified):**

- BALER-01: `forage.ts:1269-1278`; `order.machineId` is the power unit (`registry-work-order-activation.ts:1109-1129`); `machinery-system.ts:1365` lot lookup `L-${order.id}` versus `canonicalForageInventoryLotId` (`forage.ts:1042`); `calibration.ts:304-331`.
- BALER-02: `scheduler/index.ts:2406-2410`.
- BALER-03: `hire-contractor.ts:199, 778`; only harvest/spray/till apply field effects.
- BALER-04 (corrected Medium -> Low): `scheduler/index.ts:2437-2447` calls `reverseWorkOrderCosts` (`:1834-1870`) on a blocked bale; `applyMachineWear` condition loss (`machinery-system.ts:499, 521`) is not reversed.
- BALER-05 (invalidated): `machineSaleQuoteCents` (`machinery.ts:1773-1778`) uses `realisticResaleValueCents` (`:565-580`, hours/age).
- BALER-06: `machinery.ts:181` (`COLD_WEAR_MULTIPLIER = 4`), `:994-1022`; helper visibility.
- BALER-07 (invalidated): `applyMachineLayUp` posts 8,500¢ at `machinery-system.ts:2457-2474`.
- BALER-08: `tools/registry/machinery.ts:332-347`; `calibration.ts:304-331`.
- NEW-01: Night lay-up has no cash guard, unlike `machinery-logistics.ts:1485-1489`; no invariant forbids negative cash (`state/invariants.ts:210-214`).

**Read queries used:** `forage.ts` 1020-1330, `machinery-system.ts` 260-530/1160-1390/2395-2530, `scheduler/index.ts` 1820-2010/2290-2460, `machinery.ts` 170-190/470-590/970-1030/1760-1840, `calibration.ts` 40-110/290-340, `tools/registry/machinery.ts` 300-350/1430-1580, `tools/registry/machinery/hire-contractor.ts` 180-230/740-830, `tools/registry/machinery-logistics.ts` 1480-1530, `state/invariants.ts` 200-220. Greps: `applyCalibrationConsequences|L-\$\{order\.id\}`, `applyMachineLayUp|MACHINE_LAY_UP_COST_CENTS`, `deliveredCalibrationDays`, `resaleValueAtCondition\(`, `reverseWorkOrderCosts`.

**Not re-verified:** runtime dispatch, breakdown rolls, auction noise, second-year persistence, economic viability. Runtime remains **not re-probed**.

**Evidence-class summary:** all enhancement dispositions are **source-verified**; no **committed-artifact** or **runtime-probed** claim was added.
