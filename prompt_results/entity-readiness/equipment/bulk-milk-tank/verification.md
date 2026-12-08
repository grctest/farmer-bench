# Verification - bulk milk tank

## Method

Source-first audit of the current tree. I read the prompt, the shared brief, and the relevant lat.md design intent, then traced each stage from the public tool through schema/registration, handler, engine mutation, Night/tick caller, observation, ledger/NAV and invariants. No `lat` CLI was used. No runtime probe was authorised.

## Sources read (direct)

- `src/farmbench/catalog/equipment.ts`, `src/farmbench/catalog/data/equipment.json`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `calibration.ts`, `equipment-acquisition.ts`, `dairy-operations.ts`, `storage-logistics.ts`, `scoring.ts`, `state/invariants.ts`
- `src/farmbench/engine/livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock.ts`, `observe.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `animal-care.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`, `registry-livestock-sales.ts`
- `src/farmbench/runner/dispatcher.ts`, `src/farmbench/engine/scenario.ts`

## Evidence classes used

- **source-verified** for every line/symbol cited in the stage matrices.
- **committed-artifact** only where a prompt note was accepted as prior context (not relied on for a verdict).
- No **runtime-probed** claims.
- No **historical** claims used to establish current status.

## Claims not verified

- Economic viability of one 2,000 L tank over a fixed seed (no run).
- Second-year persistence of temperature/condition/service history (reasoned by state persistence, not run).
- Whether a particular seed can service the cooler before a warm dump.

## Runtime probes not performed

No `bun test`, no check chain, no live model provider, no public-dispatcher probe.

## Prior-audit / prompt-note items checked

| Item | Status in current source |
|---|---|
| COMMON-06 recommendationId in buy_machine schema | Checked: `fallbackArgKeysFor` admits it. Resolved. |
| COMMON-08 lay-up silent no-op | Checked: `lay_up_machine` returns NO_COVERED_STORAGE/SHED_FAILED and posts 8,500 c. Resolved. |
| Invariants only at effect/tick boundaries | Checked: `dispatcher.ts:1520` runs `assertStateInvariants` on post-invoke state. Resolved. |
| F-EQ-02 odometer only in realism ruleset | Checked: `applyMachineOdometer` runs unconditionally in `createMachinerySystem` (line 674). Resolved. |
| Thermostat seam | Checked: `CALIBRATION_KINDS` includes thermostat and 0.6 lapse factor applies. Resolved, but see BT-01 for the missing purchase stamp. |
| TANK-HEADROOM-OBS | Checked: still absent from `buildObservation`. Remains Medium (BT-02). |

## Uncertainties

- Line numbers are from the current checkout and may drift on later edits.
- I did not exhaustively read every lat.md file; I prioritised the machinery, dairy, calibration, scoring and observation seams the stages depend on.

## Enhancement pass

Re-verified with read/grep only (no bash, tests, harness, model provider or lat CLI):

- BT-01: `deliveredCalibrationDays` maps plant/spray/harvest only (`machinery.ts:332-347`);
  `bulk_tank` has capability `construct` (`equipment.json:990`); missing stamp means never
  calibrated (`calibration.ts:317-319`); 0.6 factor at `dairy-operations.ts:468-477`. Confirmed.
- BT-02: observation publishes `tankTempC` only (`observe.ts:303-312, 553-562`); occupancy is
  read at `registry-livestock.ts:1549`. Confirmed.
- BT-03: used-immediate is documented in the `buy_machine` description (`machinery.ts:825`) and
  applies to all equipment. Re-graded Medium -> Low (prompt drift).
- BT-04: no six-night cap; attenuation at `machinery-system.ts:2574-2582`. Confirmed, shared
  with the beet and chisel-plow reports.
- BT-05: `storageCapacityAvailable` is generic (`storage-logistics.ts:754-759`). Confirmed.
- BT-06: no per-tick power debit (`livestock-tick.ts:1511-1533`). Confirmed.
- BT-07: `repossessExpiredLeases` removes the asset only (`machinery-system.ts:1569-1607`).
  Confirmed.
- NEW-01: `calibrate_equipment` re-stamps and re-charges without an interval guard
  (`machinery-logistics.ts:271-305`).
- NEW-02: `coldStartFailureRisk` only scales condition loss; no discrete failure/retry.

Could not be re-verified: any dispatcher outcome, second-year persistence and one-tank economic
viability. Runtime not re-probed.

Queries: greps for `tankTempC|milkUsedL|milkCapacityL|bulkTankOccupancyLitres|
COLD_WEAR_MULTIPLIER|machineColdExposureLossPct|calibrate_equipment|repossessExpiredLeases|
realisticResaleValueCents|USED_MACHINE_CONDITION`, then direct reads of `machinery.ts`
(300-347, 940-1298), `dairy-operations.ts` (430-510), `calibration.ts` (1-120, 295-332),
`observe.ts`, `livestock-tick.ts` (1500-1580), `machinery-logistics.ts` (110-390),
`machinery-system.ts` (1565-1614, 2529-2608), `equipment.json` (bulk_tank row).

Evidence-class summary: source-verified only; no committed-artifact, runtime-probed or
historical claims added.
