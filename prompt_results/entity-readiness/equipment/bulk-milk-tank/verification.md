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
