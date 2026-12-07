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
