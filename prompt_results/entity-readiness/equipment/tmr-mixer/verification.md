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

## Enhancement pass

Re-verified against the current tree (read/grep only, no dispatcher):

- Catalog row: `equipment.json:918-943` (specialist T1, tractor, 75 hp,
  `fuel_l_per_hour: 5`, `fuel_capacity_l: null`, `construct`, lead 7).
- `mix_tmr`: `inputs.ts:606` entry; component checks `:675-767`; tank default
  `:127`, `:986`; fuel/wear `:1005-1034`; machine write `:1068-1078`;
  ration lot `:1101-1130`; herd stamp `:1131-1155`; output append `:1159`.
- Feed path stamp: `registry-livestock.ts:910-975`; milk multiplier
  `livestock-tick-helpers.ts:527-532`.
- Calibration: `calibration.ts:47-60`, `:84-99` (`tmr_mixer`, 180 d);
  `machinery-logistics.ts:67-106`.
- Storage helper absence: no `storageCapacityAvailable` import/call in
  `inputs.ts`.

Queries used: `fedTMRUntilDay|fedTMRUntilYear|fedTMR`,
`TMR_DEFAULT_TANK_CAPACITY_L`, `storageCapacityAvailable|totalKg|BATCH`,
`"id": "tmr_mixer"`, `CALIBRATION_INTERVAL_DAYS`.

Evidence-class summary: all re-checked claims source-verified; none corrected
or invalidated, no new finding. TMR-M3's fix was retargeted to the output lot.
No runtime probe was performed.
