# Verification — Roller

## Method

Direct reads and greps of the current source tree. The `lat` CLI is not installed; semantic search was not used. No `bun test`, no full check chain, no model provider, no dispatcher probe.

## Sources read

`catalog/data/equipment.json`, `catalog/equipment.ts`, `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/crop-operations.ts`, `engine/timing-curves.ts`, `engine/calibration.ts`, `engine/equipment-acquisition.ts`, `engine/fuel-pricing.ts`, `engine/scheduler/index.ts`, `engine/scheduler/machine-capability.ts`, `engine/scoring.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`, `tools/registry/machinery.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-configure.ts`, `machinery-logistics.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `tools/registry/scheduler.ts`, `tools/registry/field-work.ts`.

## Evidence classes used

source-verified only; no committed-artifact, runtime-probed or historical claims were used to establish status.

## Claims not verified

- Runtime dispatcher/scheduler behaviour.
- Economic viability over a fixed-seed year.
- That the roll crust settlement produces a measurable yield change in a real run.

## Runtime probes not performed

None authorised; seed/ruleset/scenario/horizon recorded in the README for reproducibility only.

## Prior-audit items checked

| Item | Status in current source |
|---|---|
| ROLLER-R-01 second roller purchase | **Appears resolved**: not in `starting_fleet`, so duplicate acquisition is refused |
| ROLLER-R-02 `crustingStandFactor` deprecated alias | **Open**: alias still exported (`engine/timing-curves.ts:233-245`) |
| ROLL-CRUST-LOOP | Resolved: in-window roll halves crust loss and updates emergence |
| ROLL-NO-CALIBRATION | Resolved: no fake roller calibration kinds |
| COMMON-08 lay-up no-op | Resolved: explicit codes and one 8,500¢ line |
| F-EQ-02 odometer | Resolved: unconditional Night pass |

## Enhancement pass

Re-verified source-first against the current tree. No runtime probe was run; fixed setup for any future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days (the README's recorded `farmbench`/`realism` context is kept for reproducibility).

**Re-verified claims**

- Catalog row: `equipment.json:554-580` - 700,000 / 367,500 / 15,750, T1, required power 75 hp, 6.1 m, `roll`, lead 0, `fuel_capacity_l: null` (source-verified). No `roller` in `starting_fleet` (`:1001-1062`).
- Duplicate acquisition: `machinery.ts:602-614` (source-verified).
- Used condition: `USED_MACHINE_CONDITION = 58` `machinery.ts:639`; used branch `registry/machinery.ts:1147-1181` (condition 58, 2000 h, used quote basis) (source-verified).
- Wear/cold: `machinery.ts:181` (cold multiplier 4); `machinery-system.ts:449-450` (wear factor) (source-verified).
- Cold exposure: skip condition `machinery-system.ts:2555-2560`; water-freeze risk `:2570-2573`; `sprayerWaterFreezeRisk` `machinery.ts:1509-1511`; attenuation `machinery-system.ts:2574-2582`; breakdown cold branch `:378-383` (source-verified).
- `winterExposureEligible: true` for starting and bought machines: `scenario.ts:600`; `registry/machinery.ts:1158` (source-verified).
- Roll settlement: `crop-operations.ts:2010-2109` (in-window `earnsBonus`, wet `crustPenalty`, single-use leg); window refusal `registry-work-order-activation.ts:232-262`; `ROLL_WINDOW_DAYS = 5` `timing-curves.ts:1153` (source-verified).
- Lay-up/activation: `machinery-system.ts:2318, 2404-2527`; `MACHINE_LAID_UP` at `registry-work-order-activation.ts:1351-1360` (source-verified).
- Alias: `timing-curves.ts:233-245`; grep over `src` finds no caller (source-verified).

**Not re-verifiable from source**

- Dispatcher/scheduler behaviour and the realised yield effect of a roll pass (no runtime probe).
- Economic viability over one season.

**Queries used (read/grep only, no lat CLI)**

- `grep winterExposureEligible` over `src/farmbench` (`*.ts`); `grep crustingStandFactor` over `src` (`*.ts`); `grep calibrationDays` over `engine`/`tools` (`*.ts`).
- `grep ROLL_WINDOW_DAYS` over `timing-curves.ts`; `grep USED_MACHINE_HOURS|USED_MACHINE_CONDITION` over `src/farmbench`.
- `read equipment.json:548-587, 990-1063`; `read machinery.ts:585-634, 960-1014`; `read timing-curves.ts:220-254`; `read machinery-system.ts:370-419, 2310-2609`; `read crop-operations.ts:2000-2109`; `read registry-work-order-activation.ts:220-274, 1340-1369`.

**Evidence-class summary**

- source-verified: all findings and re-checked stage claims.
- committed-artifact: catalog JSON literals.
- runtime-probed: none.
- historical: none relied on.

**Disposition summary:** confirmed 3 (RL-01, RL-03, RL-04); corrected 1 (RL-02, Low -> Medium); invalidated 0; new 1 (NEW-01).
