# TMR mixer verification

## Method

Source-first audit of `/workspace/farmer-bench` on 2026-12-07 via direct reads and grep. No `lat` CLI, no `bun test`, no dispatcher probe, no model provider.

## Sources read

- `src/farmbench/catalog/equipment.ts`, `src/farmbench/catalog/data/equipment.json` (`tmr_mixer`)
- `src/farmbench/tools/registry/inputs.ts` (`mix_tmr`), `src/farmbench/tools/registry/machinery.ts`, `machinery-repair.ts`, `machinery-logistics.ts`, `machinery-auction.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `fuel-pricing.ts`
- `src/farmbench/engine/livestock-ration.ts`, `livestock-tick-helpers.ts`, `livestock-tick.ts`, `dairy-operations.ts`, `livestock-husbandry.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `src/farmbench/engine/scheduler/capacity.ts`, `machine-capability.ts`
- Design intent from the `lat.md` section names cited in the prompt.

## Evidence classes used

source-verified (all findings). No committed-artifact, runtime-probed or historical claims.

## Claims not verified

- 365-day profitability and terminal-state reachability.
- Whether the dispatcher accepts every `mix_tmr` alias end to end.
- The exact milk-yield overstatement from TMR-H1 in a real run.

## Runtime probes not performed

None. All runtime behaviour is "not re-probed".

## Prior-audit items checked

| Item | Status |
|------|--------|
| COMMON-06 `recommendationId` | Resolved in `fallbackArgKeysFor` |
| COMMON-08 lay-up no-op | Resolved - `lay_up_machine` returns explicit codes |
| Invariants at effect/tick boundaries | Resolved - dispatcher runs `assertStateInvariants` on post-invoke state |
| F-EQ-02 odometer in realism ruleset only | Resolved - unconditional Night pass |
| No-calibration-seam | Resolved - `tmr_mixer` is a calibration kind (180 d) and `tmrCalibrationDebitPct` is persisted, priced and consumed by `livestock-husbandry.ts` |
| tmr-tank (no catalog tank, 100 L default) | **Still open** - TMR-M1 |
